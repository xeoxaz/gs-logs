# Router syslog viewer

Receives IPv4 UDP syslog messages and prints colored logs to the console.
The default listener is `0.0.0.0:514`.

## Run on Windows

Install dependencies with Bun:

```powershell
bun install
bun run start
```

Configure the router to send UDP syslog to this computer's LAN IPv4 address,
port 514. Windows Firewall must permit that traffic. Restrict any inbound
firewall rule to the router's address. UDP messages are not authenticated.

To send a local sample while the receiver is running:

```powershell
bun run test_client.ts
```

## Configuration

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `SYSLOG_HOST` | `0.0.0.0` | Local IPv4 address to bind |
| `SYSLOG_PORT` | `514` | UDP port; 0 requests an available port |
| `SYSLOG_DEBUG` | disabled | Set to `1` for raw and parsed diagnostics |
| `NO_COLOR` | unset | Set to any value to disable output colors |
| `SYSLOG_TARGET` | `127.0.0.1` | Destination used only by the sample sender |

Example with a different port:

```powershell
$env:SYSLOG_PORT = '5514'
$env:SYSLOG_DEBUG = '1'
bun run start
```

Press Ctrl+C to close the receiver.

## Structure and extension

- `index.ts` connects configuration, the receiver, and console output.
- `src/config.ts` reads and validates environment configuration.
- `src/types.ts` defines messages, sources, received entries, and output functions.
- `src/parser.ts` parses priority and the original legacy timestamp/host/process format.
- `src/formatter.ts` formats messages and filters terminal control characters.
- `src/console-sink.ts` writes entries to the console.
- `src/server.ts` owns UDP reception and accepts a parser and output function.

A sink is a function that receives a `LogEntry`. Supply a different sink to
store, filter, or forward logs. Supply a different parser to support a different
message format. Importing these modules does not start a listener.

```typescript
import { createSyslogReceiver } from './src/server.ts';

const receiver = createSyslogReceiver({
  host: '127.0.0.1',
  port: 5514,
  sink: (entry) => console.log(JSON.stringify(entry)),
  onError: (error) => console.error(error),
});
receiver.start();
// Call receiver.close() to stop it.
```

The parser preserves unknown message text. It does not implement full RFC 5424
parsing. Invalid priority prefixes remain in the content. Multiline content and
trailing whitespace are preserved. Console output filters terminal control
characters; custom sinks receive the original raw text and parsed values.

Debug output is opt-in. Colored display remains enabled by default.
No built-in file storage, rotation, delivery guarantee, or sender allowlist is
provided. A packet handler or sink failure is reported through `onError`; a
socket error closes the socket. Custom sinks must be synchronous. Applications
that perform asynchronous writes must manage their own queue and errors.

## Verification

```powershell
bun run typecheck
bun run test
```

The tests use `node:test` and can also run under a recent Node.js version with
TypeScript stripping support:

```powershell
node --test test_parse.ts
```

Tests cover a synthetic router sample, multiline preservation, unknown input,
priority validation, terminal output filtering, configuration, and a real UDP
loopback message using an automatically assigned port.

## License

No open-source license has been selected for this repository.
