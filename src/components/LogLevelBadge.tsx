import { levelStyles } from "../styles/StatusStyle";
import { toLogLevel } from "../utils/logLevels";
import StatusBadge from "./StatusBadge";

function LogLevelBadge({ level }: { level: number }) {
  const label = toLogLevel(level);
  return <StatusBadge status={label} style={levelStyles[label]} />;
}

export default LogLevelBadge;
