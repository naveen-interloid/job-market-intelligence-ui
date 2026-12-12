export type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";

export function toLogLevel(level: number): LogLevel {
  if (level >= 40) return "ERROR";
  if (level >= 30) return "WARN";
  if (level >= 20) return "INFO";
  return "DEBUG";
}
