export interface SyslogMessage {
  priority?: number;
  facility?: number;
  severity?: number;
  timestamp?: string;
  hostname?: string;
  process?: string;
  pid?: string;
  content: string;
}

export interface LogSource {
  address: string;
  port: number;
}

export interface LogEntry {
  raw: string;
  message: SyslogMessage;
  source: LogSource;
  receivedAt: Date;
}

export type LogSink = (entry: LogEntry) => void;
