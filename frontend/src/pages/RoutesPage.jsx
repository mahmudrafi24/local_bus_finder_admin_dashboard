import { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchRoutes, createRoute, updateRoute, deleteRoute } from "../store/routesSlice";
import PageWrapper from "../components/layout/PageWrapper";
import TopBar from "../components/layout/TopBar";
import GlassCard from "../components/ui/GlassCard";
import DataTable from "../components/ui/DataTable";
import Modal from "../components/ui/Modal";
import toast from "react-hot-toast";
import { HiPencil, HiTrash, HiPlus, HiX } from "react-icons/hi";
import { formatStops } from "../utils/routeUtils";

export default function RoutesPage() {
  const dispatch = useDispatch();
  const { routes, total, page, pages, loading } = useSelector((state) => state.routes);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editRoute, setEditRoute] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Form state
  const [formName, setFormName] = useState("");
  const [formNameBn, setFormNameBn] = useState("");
  const [formStops, setFormStops] = useState([""]);

  const loadRoutes = useCallback(() => {
    dispatch(fetchRoutes({ page: currentPage, search }));
  }, [dispatch, currentPage, search]);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      dispatch(fetchRoutes({ page: 1, search }));
    }, 300);
    return () => clearTimeout(timer);
  }, [search, dispatch]);

  const openCreate = () => {
    setEditRoute(null);
    setFormName("");
    setFormNameBn("");
    setFormStops([""]);
    setShowModal(true);
  };

  const openEdit = (route) => {
    setEditRoute(route);
    setFormName(route.busName);
    setFormNameBn(route.busNameBn || "");
    setFormStops([...route.stops]);
    setShowModal(true);
  };

  const handleSubmit = async () => {
    const stops = formStops.filter((s) => s.trim());
    if (!formName.trim() || stops.length < 2) {
      toast.error("Bus name and at least 2 stops required");
      return;
    }
    try {
      if (editRoute) {
        await dispatch(updateRoute({ id: editRoute._id, data: { busName: formName, busNameBn: formNameBn, stops } })).unwrap();
        toast.success("Route updated");
      } else {
        await dispatch(createRoute({ busName: formName, busNameBn: formNameBn, stops })).unwrap();
        toast.success("Route created");
      }
      setShowModal(false);
    } catch (err) {
      toast.error(err.message || "Failed to save route");
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await dispatch(deleteRoute(deleteConfirm._id)).unwrap();
      toast.success("Route deleted");
      setDeleteConfirm(null);
    } catch (err) {
      toast.error("Failed to delete route");
    }
  };

  const addStop = () => setFormStops([...formStops, ""]);
  const removeStop = (idx) => setFormStops(formStops.filter((_, i) => i !== idx));
  const updateStop = (idx, val) => {
    const updated = [...formStops];
    updated[idx] = val;
    setFormStops(updated);
  };

  const columns = [
    { key: "busName", label: "Bus Name" },
    { key: "stops", label: "Route", render: (row) => formatStops(row.stops) },
    { key: "stopsCount", label: "Stops", render: (row) => row.stops?.length || 0 },
    { key: "createdAt", label: "Created", render: (row) => new Date(row.createdAt).toLocaleDateString() },
  ];

  return (
    <>
      <TopBar title="Routes" />
      <div className="page-content">
        <PageWrapper>
          <div className="table-header">
            <input
              className="table-search"
              placeholder="Search routes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="btn-primary" style={{ width: "auto", padding: "8px 20px" }} onClick={openCreate}>
              <HiPlus /> Add Route
            </button>
          </div>

          <GlassCard>
            <DataTable
              columns={columns}
              data={routes}
              loading={loading}
              actions={(row) => (
                <>
                  <button className="btn-icon" onClick={() => openEdit(row)} title="Edit"><HiPencil /></button>
                  <button className="btn-icon" onClick={() => setDeleteConfirm(row)} title="Delete" style={{ color: "var(--accent-red)" }}><HiTrash /></button>
                </>
              )}
            />
            {pages > 1 && (
              <div className="table-pagination">
                <span>Showing {routes.length} of {total} routes</span>
                <div className="pagination-buttons">
                  <button className="btn-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)}>Previous</button>
                  <span style={{ padding: "8px 12px", fontSize: 13, color: "var(--text-secondary)" }}>Page {currentPage} of {pages}</span>
                  <button className="btn-secondary" disabled={currentPage === pages} onClick={() => setCurrentPage(currentPage + 1)}>Next</button>
                </div>
              </div>
            )}
          </GlassCard>

          {/* Create/Edit Modal */}
          <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editRoute ? "Edit Route" : "Add New Route"}>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Bus Name</label>
                <input className="form-input" value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Gabtoli - Sadarghat" />
              </div>
              <div className="form-group">
                <label className="form-label">Bus Name (Bangla)</label>
                <input className="form-input" value={formNameBn} onChange={(e) => setFormNameBn(e.target.value)} placeholder="e.g. গাবতলী - সদরঘাট" />
              </div>
              <div className="form-group">
                <label className="form-label">Stops</label>
                <div className="stops-list">
                  {formStops.map((stop, idx) => (
                    <div key={idx} className="stop-input-row">
                      <span className="stop-number">{idx + 1}</span>
                      <input className="form-input" value={stop} onChange={(e) => updateStop(idx, e.target.value)} placeholder={`Stop ${idx + 1}`} />
                      {formStops.length > 1 && (
                        <button className="btn-icon" onClick={() => removeStop(idx)} style={{ color: "var(--accent-red)" }}><HiX /></button>
                      )}
                    </div>
                  ))}
                </div>
                <button className="btn-secondary" onClick={addStop} style={{ marginTop: 8, alignSelf: "flex-start" }}>
                  <HiPlus style={{ marginRight: 4 }} /> Add Stop
                </button>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" style={{ width: "auto", padding: "10px 24px" }} onClick={handleSubmit}>
                {editRoute ? "Update" : "Create"}
              </button>
            </div>
          </Modal>

          {/* Delete Confirm Modal */}
          <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Route">
            <div className="modal-body">
              <p>Are you sure you want to delete <strong>{deleteConfirm?.busName}</strong>?</p>
              <p style={{ color: "var(--text-secondary)", fontSize: 13 }}>This will also remove it from Firestore. This action cannot be undone.</p>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn-danger" onClick={handleDelete}>Delete</button>
            </div>
          </Modal>
        </PageWrapper>
      </div>
    </>
  );
}
