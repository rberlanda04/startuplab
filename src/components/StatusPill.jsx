import { STATUS_LABEL } from "../data/stagesData";

export default function StatusPill({ status }) {
  const key = status || "a_fazer";
  return <span className={`status-pill status-${key}`}>{STATUS_LABEL[key] ?? key}</span>;
}
