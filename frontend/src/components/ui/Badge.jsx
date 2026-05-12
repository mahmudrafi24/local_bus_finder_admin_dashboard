export default function Badge({ variant = "pending", children }) {
  return (
    <span className={`badge badge-${variant}`}>
      {children}
    </span>
  );
}
