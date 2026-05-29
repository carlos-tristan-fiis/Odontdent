// Roles.jsx
import { useState, useEffect, useMemo } from "react";
import DataTable from "../components/table";
import PlantillaForm from "../components/plantillaform";
import Button from "../components/button";
import StatusPopup from "../components/statuspopup";
import ConfirmPopup from "../components/confirmpopup";
import { FaEdit, FaTrash, FaPlus, FaBan, FaUserShield, FaAlignLeft } from "react-icons/fa";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function Roles() {
  const [roles, setRoles] = useState([]);
  const [filterStatus, setFilterStatus] = useState("ACTIVO");
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formDefaults, setFormDefaults] = useState({});
  const [popup, setPopup] = useState({ show: false, type: "success", message: "" });
  const [confirmPopup, setConfirmPopup] = useState({ show: false, action: null, message: "", params: null });
  const [loading, setLoading] = useState(false);

  // =========================
  // Cargar roles
  // =========================
  useEffect(() => { fetchRoles(); }, []);

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/roles`);
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data = await res.json();
      setRoles(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error cargando roles:", err);
      showPopupFunc("error", "No se pudieron cargar los roles. Revisa el backend.");
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // Filtrado de roles
  // =========================
  const filteredRoles = useMemo(() => {
    if (filterStatus === "TODOS") return roles;
    return roles.filter(r => r.estado_registro === filterStatus);
  }, [roles, filterStatus]);

  // =========================
  // Popups y confirmaciones
  // =========================
  const showPopupFunc = (type, message, autoClose = true, duration = 3000) => {
    setPopup({ show: false });
    setPopup({ show: true, type, message });
    if (autoClose) setTimeout(() => setPopup({ show: false }), duration);
  };

  const requestConfirmation = (message, action, params = null) => {
    setConfirmPopup({ show: true, message, action, params });
  };

  const handleConfirmAction = async () => {
    if (confirmPopup.action) await confirmPopup.action(confirmPopup.params);
    setConfirmPopup({ show: false, message: "", action: null, params: null });
  };

  const handleCancelAction = () => {
    setConfirmPopup({ show: false, message: "", action: null, params: null });
  };

  // =========================
  // CRUD Roles
  // =========================
  const handleDeleteRole = async (id) => {
    try {
      const res = await fetch(`${API_URL}/roles/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al desactivar rol");
      setRoles(prev => prev.map(r => r.id_rol === id ? { ...r, estado_registro: "INACTIVO" } : r));
      showPopupFunc("warning", data.msg || "Rol desactivado correctamente", false);
    } catch (err) {
      showPopupFunc("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handleActivateRole = async (id) => {
    try {
      const res = await fetch(`${API_URL}/roles/${id}/activar`, { method: "PUT" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al activar rol");
      setRoles(prev => prev.map(r => r.id_rol === id ? { ...r, estado_registro: "ACTIVO" } : r));
      showPopupFunc("success", data.msg || "Rol activado correctamente", false);
    } catch (err) {
      showPopupFunc("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handlePermanentDeleteRole = async (id) => {
    try {
      const res = await fetch(`${API_URL}/roles/${id}/delete`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error eliminando rol");
      setRoles(prev => prev.filter(r => r.id_rol !== id));
      showPopupFunc("error", data.msg || "Rol eliminado permanentemente 🗑️", false);
    } catch (err) {
      showPopupFunc("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  // =========================
  // Agregar / Editar
  // =========================
  const handleAddRoleClick = () => {
    setFormDefaults({ nombre_perfil: "", descripcion: "" });
    setIsEditing(false); setEditingId(null); setShowForm(true);
  };

  const handleEditRole = (id) => {
    const r = roles.find(r => r.id_rol === id);
    if (!r) return;
    setFormDefaults({
      nombre_perfil: r.nombre_perfil || "",
      descripcion: r.descripcion || "",
    });
    setIsEditing(true); setEditingId(id); setShowForm(true);
  };

  const handleSaveRole = async (data) => {
    const method = isEditing ? "PUT" : "POST";
    const url = isEditing ? `${API_URL}/roles/${editingId}` : `${API_URL}/roles`;
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || result.msg || "Error guardando rol");
      }
      await fetchRoles();
      setShowForm(false); setEditingId(null); setIsEditing(false);
      showPopupFunc("success", isEditing ? "Rol actualizado con éxito" : "Rol registrado con éxito");
    } catch (err) {
      showPopupFunc("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  // =========================
  // Formulario y tabla
  // =========================
  const fieldsForm = useMemo(() => [
    { name: "nombre_perfil", label: "Nombre del rol", placeholder: "Ej: Administrador", icon: <FaUserShield />, rules: { required: "Requerido" , minLength: { value: 4, message: "Debe tener al menos 4 caracteres" }}},
    { name: "descripcion", label: "Descripción", placeholder: "Descripción del rol", icon: <FaAlignLeft />, type: "textarea",rules: {required: "Requerido",maxLength: { value: 500, message: "Máximo 500 caracteres" } }},
  ], []);

  const roleColumns = [
    { label: "Nombre del Rol", field: "nombre_perfil" },
    { label: "Descripción", field: "descripcion" },
    { label: "Status", field: "estado_registro" },
  ];

  const tableActions = [
    {
      icon: (row) => row.estado_registro === "ACTIVO" ? <FaBan className="text-red-500 cursor-pointer" /> : <FaPlus className="text-green-500 cursor-pointer" />,
      onClick: (row) =>
        row.estado_registro === "ACTIVO"
          ? requestConfirmation("¿Desea desactivar este rol?", handleDeleteRole, row.id_rol)
          : requestConfirmation("¿Desea reactivar este rol?", handleActivateRole, row.id_rol),
    },
    {
      icon: (row) => row.estado_registro === "ACTIVO" ? <FaEdit className="text-blue-500 cursor-pointer" /> : <FaTrash className="text-gray-700 cursor-pointer" />,
      onClick: (row) =>
        row.estado_registro === "ACTIVO"
          ? handleEditRole(row.id_rol)
          : requestConfirmation("¿Eliminar este rol permanentemente?", handlePermanentDeleteRole, row.id_rol),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Roles</h2>
        <Button onClick={handleAddRoleClick} icon={<FaPlus />}>Agregar Rol</Button>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <label className="font-medium text-gray-700">Estado:</label>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className={`border rounded-lg px-3 py-2 ${
            filterStatus === "ACTIVO"
              ? "bg-green-300"
              : filterStatus === "INACTIVO"
              ? "bg-red-300"
              : "bg-gray-300"
          }`}
        >
          <option value="TODOS">Todos</option>
          <option value="ACTIVO">Activo</option>
          <option value="INACTIVO">Inactivo</option>
        </select>
      </div>

      {loading ? (
        <p className="text-center text-gray-500 py-4">Cargando roles...</p>
      ) : (
        <div className="max-h-[600px] overflow-y-auto pr-2">
        <DataTable
          data={filteredRoles}
          columns={roleColumns}
          actions={tableActions.map(a => ({
            icon: (row) => a.icon(row),
            onClick: (row) => a.onClick(row),
          }))}
        />
        </div>   
      )}

      {showForm && (
        <PlantillaForm
          title="Rol"
          fields={fieldsForm}
          defaultValues={formDefaults}
          isEditing={isEditing}
          onSubmit={handleSaveRole}
          onCancel={()=>setShowForm(false)}
        />
      )}

      {popup.show && <StatusPopup type={popup.type} message={popup.message} onClose={()=>setPopup({show:false})} />}
      {confirmPopup.show && (
        <ConfirmPopup
          message={confirmPopup.message}
          onConfirm={handleConfirmAction}
          onCancel={handleCancelAction}
        />
      )}
    </div>
  );
}

