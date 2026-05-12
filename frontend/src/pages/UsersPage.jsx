import { useEffect, useState } from "react";
import PageWrapper from "../components/layout/PageWrapper";
import TopBar from "../components/layout/TopBar";
import GlassCard from "../components/ui/GlassCard";
import DataTable from "../components/ui/DataTable";
import Badge from "../components/ui/Badge";
import api from "../api/axiosInstance";
import toast from "react-hot-toast";
import { HiShieldCheck, HiOutlineBan } from "react-icons/hi";

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/users");
      setUsers(res.data.users);
    } catch (error) {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleAdmin = async (uid) => {
    try {
      const res = await api.put(`/users/${uid}/admin`);
      toast.success(res.data.message);
      fetchUsers();
    } catch (error) {
      toast.error("Failed to update admin status");
    }
  };

  const toggleDisable = async (uid) => {
    try {
      const res = await api.put(`/users/${uid}/disable`);
      toast.success(res.data.message);
      fetchUsers();
    } catch (error) {
      toast.error("Failed to update user status");
    }
  };

  const columns = [
    {
      key: "email",
      label: "User",
      render: (row) => (
        <div className="user-row-info">
          <div className="user-avatar">{row.email?.charAt(0)?.toUpperCase()}</div>
          <div>
            <div className="user-name">{row.displayName || "No name"}</div>
            <div className="user-email">{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: "isAdmin",
      label: "Role",
      render: (row) => row.isAdmin ? <Badge variant="admin">Admin</Badge> : <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>User</span>,
    },
    {
      key: "disabled",
      label: "Status",
      render: (row) => row.disabled ? <Badge variant="rejected">Disabled</Badge> : <Badge variant="approved">Active</Badge>,
    },
    {
      key: "lastSignInTime",
      label: "Last Sign In",
      render: (row) => row.lastSignInTime ? new Date(row.lastSignInTime).toLocaleDateString() : "Never",
    },
  ];

  return (
    <>
      <TopBar title="Users" />
      <div className="page-content">
        <PageWrapper>
          <GlassCard>
            <DataTable
              columns={columns}
              data={users}
              loading={loading}
              actions={(row) => (
                <>
                  <button
                    className="btn-icon"
                    onClick={() => toggleAdmin(row.uid)}
                    title={row.isAdmin ? "Remove Admin" : "Make Admin"}
                    style={{ color: row.isAdmin ? "var(--accent-purple)" : "var(--text-secondary)" }}
                  >
                    <HiShieldCheck />
                  </button>
                  <button
                    className="btn-icon"
                    onClick={() => toggleDisable(row.uid)}
                    title={row.disabled ? "Enable User" : "Disable User"}
                    style={{ color: row.disabled ? "var(--accent-teal)" : "var(--accent-red)" }}
                  >
                    <HiOutlineBan />
                  </button>
                </>
              )}
            />
          </GlassCard>
        </PageWrapper>
      </div>
    </>
  );
}
