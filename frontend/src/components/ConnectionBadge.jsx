export default function ConnectionBadge({ connected }) {
  return <span className="connection" role="status" data-connected={connected}>{connected ? "En línea" : "Sin conexión"}</span>;
}
