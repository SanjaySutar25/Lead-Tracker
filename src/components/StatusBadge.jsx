export default function StatusBadge({ status }) {
  const safe = String(status ?? '')
  return <span className={`badge ${safe.toLowerCase()}`}>{safe}</span>
}
