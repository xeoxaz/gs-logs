import dgram from 'node:dgram';
import { readConfig } from './src/config.ts';

const config = readConfig();

const client = dgram.createSocket('udp4');
const message = '<86>Jun  4 23:15:48 example-router dropbear[4903]: Running in background';

client.send(message, config.port, process.env.SYSLOG_TARGET ?? '127.0.0.1', (err) => {
  if (err) {
    console.error('Error sending message:', err);
  } else {
    console.log('Test message sent');
  }
  client.close();
});
