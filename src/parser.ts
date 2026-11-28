import type { SyslogMessage } from "./types.ts";

// Parse syslog priority number (facility * 8 + severity)
export function parsePriority(priorityStr: string): { facility: number; severity: number } {
  const priority = parseInt(priorityStr, 10);
  const facility = Math.floor(priority / 8);
  const severity = priority % 8;
  return {
    facility,
    severity
  };
}

// Parse syslog message
export function parseSyslogMessage(message: string): SyslogMessage {
  // Match priority: <number>
  const priorityMatch = message.match(/^<(\d+)>/);
  let remaining = message;
  let priority, facility, severity;

  if (priorityMatch?.[1] && Number(priorityMatch[1]) <= 191) {
    priority = parseInt(priorityMatch[1], 10);
    const parsed = parsePriority(priorityMatch[1]);
    facility = parsed.facility;
    severity = parsed.severity;
    remaining = message.slice(priorityMatch[0].length);
  }

  // Try to parse RFC 3164 format: Mon DD HH:MM:SS hostname process[pid]: message
  const rfc3164Match = remaining.match(/^(\w{3}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2})\s+(\S+)\s+(\S+?)(?:\[(\d+)\])?:[ \t]*([\s\S]*)$/);

  if (rfc3164Match) {
    return {
      priority,
      facility,
      severity,
      timestamp: rfc3164Match[1]!,
      hostname: rfc3164Match[2]!,
      process: rfc3164Match[3]!,
      pid: rfc3164Match[4],
      content: rfc3164Match[5]!
    };
  }

  // Fallback: return as-is
  return {
    priority,
    facility,
    severity,
    content: remaining
  };
}
