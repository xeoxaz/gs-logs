import dgram from "node:dgram";
import type { AddressInfo } from "node:net";
import { parseSyslogMessage } from "./parser.ts";
import type { LogSink, SyslogMessage } from "./types.ts";

export interface ReceiverOptions {
  host: string;
  port: number;
  sink: LogSink;
  parser?: (raw: string) => SyslogMessage;
  onError?: (error: Error) => void;
  onListening?: (address: AddressInfo) => void;
}

// Creation does not bind a port. Call start() when the application is ready.
export function createSyslogReceiver(options: ReceiverOptions) {
  const socket = dgram.createSocket("udp4");
  const parse = options.parser ?? parseSyslogMessage;
  socket.on("message", (buffer, source) => {
    try {
      const raw = buffer.toString("utf8");
      options.sink({ raw, message: parse(raw), source, receivedAt: new Date() });
    } catch (error) {
      options.onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  });
  socket.on("error", (error) => {
    socket.close();
    options.onError?.(error);
  });
  socket.on("listening", () => options.onListening?.(socket.address()));
  return {
    start: () => socket.bind(options.port, options.host),
    close: () => socket.close(),
  };
}
