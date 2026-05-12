import { motion } from "framer-motion";
import CountUp from "react-countup";
import GlassCard from "./GlassCard";

export default function StatsCard({ icon, value, label, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <GlassCard className="stats-card">
        <span className="stats-card-icon">{icon}</span>
        <span className="stats-card-value" style={{ color }}>
          <CountUp end={value} duration={1.5} />
        </span>
        <span className="stats-card-label">{label}</span>
      </GlassCard>
    </motion.div>
  );
}
