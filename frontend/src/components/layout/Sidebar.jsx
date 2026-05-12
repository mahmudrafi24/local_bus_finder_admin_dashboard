import { NavLink, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { signOut } from "firebase/auth";
import { auth } from "../../config/firebase";
import { motion } from "framer-motion";
import { HiOutlineViewGrid, HiOutlineMap, HiOutlineClock, HiOutlineUsers, HiOutlineCog, HiOutlineLogout } from "react-icons/hi";

const navItems = [
  { to: "/", icon: HiOutlineViewGrid, label: "Dashboard" },
  { to: "/routes", icon: HiOutlineMap, label: "Routes" },
  { to: "/pending", icon: HiOutlineClock, label: "Pending" },
  { to: "/users", icon: HiOutlineUsers, label: "Users" },
];

export default function Sidebar({ pendingCount = 0 }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="sidebar-logo-icon">🚌</span>
        <h2>Bus Admin</h2>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `sidebar-nav-item ${isActive ? "active" : ""}`
            }
          >
            <span className="sidebar-nav-icon"><item.icon /></span>
            {item.label}
            {item.label === "Pending" && pendingCount > 0 && (
              <span className="nav-badge">{pendingCount}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-divider" />

      <div className="sidebar-bottom">
        <button className="sidebar-nav-item" onClick={handleLogout}>
          <span className="sidebar-nav-icon"><HiOutlineLogout /></span>
          Logout
        </button>
      </div>
    </aside>
  );
}
