import { stripVTControlCharacters } from "node:util";
import type { SyslogMessage, LogSource } from "./types.ts";

export function sanitizeText(text: string): string {
  return stripVTControlCharacters(text).replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, "");
}

// ANSI color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m'
};

// Severity levels and their colors
const severityLevels: Record<number, { name: string; color: string }> = {
  0: { name: 'EMERGENCY', color: colors.red + colors.bright },
  1: { name: 'ALERT', color: colors.red + colors.bright },
  2: { name: 'CRITICAL', color: colors.red },
  3: { name: 'ERROR', color: colors.red },
  4: { name: 'WARNING', color: colors.yellow },
  5: { name: 'NOTICE', color: colors.cyan },
  6: { name: 'INFO', color: colors.green },
  7: { name: 'DEBUG', color: colors.dim }
};

// Format log for display
export function formatLog(message: SyslogMessage, rinfo: LogSource, receivedAt = new Date(), color = true): string {
  const parsed = Object.fromEntries(Object.entries(message).map(([key, value]) =>
    [key, typeof value === "string" ? sanitizeText(value) : value])) as unknown as SyslogMessage;
  const severityInfo = parsed.severity !== undefined ? severityLevels[parsed.severity] : null;
  const severityColor = severityInfo ? severityInfo.color : colors.white;
  const severityName = severityInfo ? severityInfo.name : 'UNKNOWN';

  const timestamp = receivedAt.toISOString();
  const source = `${colors.cyan}${sanitizeText(rinfo.address)}:${rinfo.port}${colors.reset}`;

  let output = '';

  // Header with source and received time
  output += `${colors.dim}[${timestamp}]${colors.reset} ${colors.bright}from${colors.reset} ${source}\n`;

  // Severity badge
  output += `  ${severityColor}[${severityName}]${colors.reset}`;

  // Hostname and process
  if (parsed.hostname) {
    output += ` ${colors.magenta}${parsed.hostname}${colors.reset}`;
  }
  if (parsed.process) {
    output += ` ${colors.blue}${parsed.process}`;
    if (parsed.pid) {
      output += `[${colors.yellow}${parsed.pid}${colors.reset}]`;
    }
    output += colors.reset;
  }

  // Timestamp from log
  if (parsed.timestamp) {
    output += ` ${colors.dim}${parsed.timestamp}${colors.reset}`;
  }

  output += '\n';

  // Message content
  output += `  ${colors.white}${parsed.content}${colors.reset}\n`;

  return color ? output : stripVTControlCharacters(output);
}
