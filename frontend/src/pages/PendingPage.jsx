import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchPending, approveRoute, rejectRoute } from "../store/pendingSlice";
import PageWrapper from "../components/layout/PageWrapper";
import TopBar from "../components/layout/TopBar";
import GlassCard from "../components/ui/GlassCard";
import Badge from "../components/ui/Badge";
import Modal from "../components/ui/Modal";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import Skeleton from "react-loading-skeleton";

function StopTimeline({ stops }) {
  return (
    <div className="stop-timeline">
      {stops.map((stop, idx) => (
        <div key={idx} className="stop-item">
          <div className="stop-line">
            <div className={`stop-dot ${idx === 0 ? "start" : idx === stops.length - 1 ? "end" : ""}`} />
            {idx < stops.length - 1 && <div className="stop-connector" />}
          </div>
          <span className={`stop-name ${idx === 0 ? "start-label" : idx === stops.length - 1 ? "end-label" : ""}`}>
            {stop}
            {idx === 0 && <span className="stop-tag">START</span>}
            {idx === stops.length - 1 && <span className="stop-tag">END</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function PendingPage() {
  const dispatch = useDispatch();
  const { pending, loading } = useSelector((state) => state.pending);
  const [selected, setSelected] = useState(null);
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [filter, setFilter] = useState("pending");

  useEffect(() => {
    dispatch(fetchPending(filter));
  }, [dispatch, filter]);

  const handleApprove = async (id) => {
    try {
      await dispatch(approveRoute(id)).unwrap();
      toast.success("Route approved!");
      setSelected(null);
    } catch (err) {
      toast.error("Failed to approve");
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    try {
      await dispatch(rejectRoute({ id: selected._id, note: rejectNote })).unwrap();
      toast.success("Route rejected");
      setSelected(null);
      setRejectModal(false);
      setRejectNote("");
    } catch (err) {
      toast.error("Failed to reject");
    }
  };

  return (
    <>
      <TopBar title="Pending Submissions" />
      <div className="page-content">
        <PageWrapper>
          <div className="table-header" style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", gap: 8 }}>
              {["pending", "approved", "rejected"].map((s) => (
                <button
                  key={s}
                  className={`btn-secondary ${filter === s ? "" : ""}`}
                  style={filter === s ? { background: "var(--accent-teal)", color: "#0A0D1A", borderColor: "var(--accent-teal)" } : {}}
                  onClick={() => { setFilter(s); setSelected(null); }}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="pending-layout">
            <div className="pending-list">
              {loading ? (
                [...Array(4)].map((_, i) => (
                  <GlassCard key={i} className="pending-card" style={{ padding: 16 }}>
                    <Skeleton width="60%" baseColor="#1E2440" highlightColor="#2a3258" />
                    <Skeleton width="40%" baseColor="#1E2440" highlightColor="#2a3258" />
                  </GlassCard>
                ))
              ) : pending.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-state-icon">📭</span>
                  <p>No {filter} submissions</p>
                </div>
              ) : (
                <AnimatePresence>
                  {pending.map((p) => (
                    <motion.div
                      key={p._id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 80, transition: { duration: 0.25 } }}
                    >
                      <GlassCard
                        className={`pending-card ${selected?._id === p._id ? "selected" : ""}`}
                        onClick={() => setSelected(p)}
                        style={{ cursor: "pointer" }}
                      >
                        <div className="pending-card-header">
                          <span className="pending-card-title">{p.busName}</span>
                          <Badge variant={p.status}>{p.status}</Badge>
                        </div>
                        <div className="pending-card-meta">
                          {p.stops?.length || 0} stops &middot; {new Date(p.submittedAt || p.createdAt).toLocaleDateString()}
                        </div>
                      </GlassCard>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            <GlassCard className="pending-detail">
              {selected ? (
                <>
                  <h2 className="pending-detail-title">{selected.busName}</h2>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 16 }}>
                    Submitted: {new Date(selected.submittedAt || selected.createdAt).toLocaleString()}
                  </div>
                  <StopTimeline stops={selected.stops} />
                  {filter === "pending" && (
                    <div className="action-row">
                      <button className="btn-approve" onClick={() => handleApprove(selected._id)}>
                        Approve
                      </button>
                      <button className="btn-reject" onClick={() => setRejectModal(true)}>
                        Reject
                      </button>
                    </div>
                  )}
                  {selected.reviewNote && (
                    <div style={{ marginTop: 16, padding: 12, background: "var(--bg-elevated)", borderRadius: 8, fontSize: 13, color: "var(--text-secondary)" }}>
                      <strong>Review Note:</strong> {selected.reviewNote}
                    </div>
                  )}
                </>
              ) : (
                <div className="empty-state">
                  <span className="empty-state-icon">👈</span>
                  <p>Select a submission to review</p>
                </div>
              )}
            </GlassCard>
          </div>

          {/* Reject Modal */}
          <Modal isOpen={rejectModal} onClose={() => setRejectModal(false)} title="Reject Submission">
            <div className="modal-body">
              <p>Rejecting: <strong>{selected?.busName}</strong></p>
              <div className="form-group">
                <label className="form-label">Reason (optional)</label>
                <textarea
                  className="reject-textarea"
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                  placeholder="Explain why this submission was rejected..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setRejectModal(false)}>Cancel</button>
              <button className="btn-reject" onClick={handleReject}>Reject</button>
            </div>
          </Modal>
        </PageWrapper>
      </div>
    </>
  );
}
