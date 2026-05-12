import { useSelector } from "react-redux";

export default function TopBar({ title }) {
  const { user } = useSelector((state) => state.auth);
  const initials = user?.email?.charAt(0)?.toUpperCase() || "A";

  return (
    <header className="topbar">
      <h1 className="topbar-title">{title}</h1>
      <div className="topbar-right">
        <div className="topbar-user">
          <span>{user?.email}</span>
          <div className="topbar-avatar">{initials}</div>
        </div>
      </div>
    </header>
  );
}
