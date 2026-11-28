export interface ServerConfig {
  host: string;
  port: number;
  debug: boolean;
  color: boolean;
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const portText = env.SYSLOG_PORT ?? "514";
  if (!/^\d+$/.test(portText) || Number(portText) > 65535) {
    throw new Error("SYSLOG_PORT must be an integer from 0 to 65535.");
  }
  return {
    host: env.SYSLOG_HOST ?? "0.0.0.0",
    port: Number(portText),
    debug: env.SYSLOG_DEBUG === "1",
    color: env.NO_COLOR === undefined,
  };
}
