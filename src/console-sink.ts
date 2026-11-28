import { formatLog, sanitizeText } from "./formatter.ts";
import type { LogSink } from "./types.ts";

export function createConsoleSink(options: { debug?: boolean; color?: boolean } = {}): LogSink {
  return (entry) => {
    if (options.debug) {
      console.error(`RAW: ${JSON.stringify(sanitizeText(entry.raw))}`);
      console.error(`PARSED: priority=${entry.message.priority}, severity=${entry.message.severity}, facility=${entry.message.facility}`);
    }
    console.log(formatLog(entry.message, entry.source, entry.receivedAt, options.color ?? true));
  };
}
