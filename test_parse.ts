import { test } from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import { parseSyslogMessage } from './src/parser.ts';
import { formatLog } from './src/formatter.ts';
import { readConfig } from './src/config.ts';
import { createSyslogReceiver } from './src/server.ts';

const sample = '<86>Jun  4 23:15:48 example-router dropbear[4903]: Running in background';

test('parses the original router message', () => {
  assert.deepEqual(parseSyslogMessage(sample), {
    priority: 86, facility: 10, severity: 6, timestamp: 'Jun  4 23:15:48',
    hostname: 'example-router', process: 'dropbear', pid: '4903', content: 'Running in background',
  });
});
test('preserves multiline content and unknown input', () => {
  assert.equal(parseSyslogMessage(sample + '\nsecond line  ').content, 'Running in background\nsecond line  ');
  assert.equal(parseSyslogMessage('unknown message').content, 'unknown message');
});
test('rejects invalid priority without discarding input', () => {
  const raw = '<999>invalid priority';
  assert.equal(parseSyslogMessage(raw).priority, undefined);
  assert.equal(parseSyslogMessage(raw).content, raw);
  for (const priority of [0, 191]) assert.equal(parseSyslogMessage(`<${priority}>hello`).priority, priority);
});
test('formats source, timestamps and severity without untrusted terminal commands', () => {
  const message = parseSyslogMessage(sample + '\x1b[2J');
  const output = formatLog(message, { address: '127.0.0.1', port: 1234 }, new Date('2026-01-01T00:00:00Z'), false);
  assert.match(output, /INFO/);
  assert.match(output, /127\.0\.0\.1:1234/);
  assert.match(output, /2026-01-01T00:00:00.000Z/);
  assert.match(output, /Running in background/);
  assert.equal(output.includes('\x1b'), false);
  assert.equal(formatLog(message, { address: 'localhost', port: 1 }).includes('\x1b[2J'), false);
});
test('validates configuration', () => {
  assert.equal(readConfig({}).port, 514);
  assert.equal(readConfig({ SYSLOG_PORT: '0' }).port, 0);
  assert.equal(readConfig({ NO_COLOR: '', SYSLOG_DEBUG: '1' }).color, false);
  for (const port of ['-1', '65536', 'abc', '1.5', '']) {
    assert.throws(() => readConfig({ SYSLOG_PORT: port }));
  }
});
test('receives a UDP message through the parser and custom sink', async () => {
  const client = dgram.createSocket('udp4');
  let receiver: ReturnType<typeof createSyslogReceiver>;
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('UDP receive timeout')), 3000);
      receiver = createSyslogReceiver({
        host: '127.0.0.1', port: 0,
        onError: (error) => { clearTimeout(timeout); reject(error); },
        onListening: ({ port }) => {
          client.send(sample, port, '127.0.0.1', (error) => {
            if (error) { clearTimeout(timeout); reject(error); }
          });
        },
        sink: (entry) => {
          clearTimeout(timeout);
          try {
            assert.equal(entry.raw, sample);
            assert.equal(entry.message.process, 'dropbear');
            assert.equal(entry.source.address, '127.0.0.1');
            assert.ok(entry.receivedAt instanceof Date);
            resolve();
          } catch (error) { reject(error); }
        },
      });
      receiver.start();
    });
  } finally {
    client.close();
    receiver!.close();
  }
});
