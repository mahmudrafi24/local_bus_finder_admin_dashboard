import { useEffect, useState } from "react";
import PageWrapper from "../components/layout/PageWrapper";
import TopBar from "../components/layout/TopBar";
import StatsCard from "../components/ui/StatsCard";
import GlassCard from "../components/ui/GlassCard";
import api from "../api/axiosInstance";
import Skeleton from "react-loading-skeleton";

const statsConfig = [
  { label: "Total Routes",   key: "totalRoutes",   icon: "🚌", color: "#00D4AA" },
  { label: "Pending Review", key: "pending",        icon: "⏳", color: "#F59E0B" },
  { label: "Approved Today", key: "approvedToday",  icon: "✅", color: "#6C63FF" },
  { label: "Total Users",    key: "totalUsers",     icon: "👤", color: "#EF4444" },
];

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [routeStats, userCount] = await Promise.all([
          api.get("/routes/stats"),
          api.get("/users/count"),
        ]);
        setStats({
          ...routeStats.data,
          totalUsers: userCount.data.totalUsers,
        });
      } catch (error) {
        console.error("Failed to fetch stats:", error);
        setStats({ totalRoutes: 0, pending: 0, approvedToday: 0, totalUsers: 0 });
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <>
      <TopBar title="Dashboard" />
      <div className="page-content">
        <PageWrapper>
          <div className="stats-grid">
            {loading
              ? statsConfig.map((s) => (
                  <GlassCard key={s.key} className="stats-card">
                    <Skeleton width={40} height={40} baseColor="#1E2440" highlightColor="#2a3258" />
                    <Skeleton width={80} height={32} baseColor="#1E2440" highlightColor="#2a3258" />
                    <Skeleton width={100} baseColor="#1E2440" highlightColor="#2a3258" />
                  </GlassCard>
                ))
              : statsConfig.map((s) => (
                  <StatsCard
                    key={s.key}
                    icon={s.icon}
                    value={stats?.[s.key] || 0}
                    label={s.label}
                    color={s.color}
                  />
                ))}
          </div>

          <GlassCard className="stats-card" style={{ padding: 24 }}>
            <h3 style={{ marginBottom: 16, fontSize: 16, fontWeight: 600 }}>Welcome to Dhaka Bus Admin</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: 14, lineHeight: 1.6 }}>
              Manage bus routes, review pending submissions from users, and monitor your fleet.
              Use the sidebar to navigate between sections.
            </p>
          </GlassCard>
        </PageWrapper>
      </div>
    </>
  );
}
