import { readConfig } from "./src/config.ts";
import { createConsoleSink } from "./src/console-sink.ts";
import { createSyslogReceiver } from "./src/server.ts";

const config = readConfig();
const receiver = createSyslogReceiver({
  ...config,
  sink: createConsoleSink(config),
  onListening: ({ address, port }) => {
    console.log(`Syslog server listening on ${address}:${port}`);
  },
  onError: (error) => {
    console.error(`Syslog error: ${error.message}`);
    process.exitCode = 1;
  },
});
receiver.start();
process.once("SIGINT", () => receiver.close());
process.once("SIGTERM", () => receiver.close());
