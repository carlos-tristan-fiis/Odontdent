import { useState, useEffect, useMemo } from "react";
import DataTable from "../components/table";
import PlantillaForm from "../components/plantillaform";
import Button from "../components/button";
import StatusPopup from "../components/statuspopup";
import ConfirmPopup from "../components/confirmpopup";
import { FaEdit, FaTrash, FaPlus, FaBan, FaLink ,FaAlignLeft, FaClipboardList } from "react-icons/fa";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function Opciones() {
  const [opciones, setOpciones] = useState([]);
  const [filterStatus, setFilterStatus] = useState("ACTIVO");
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formDefaults, setFormDefaults] = useState({});
  const [popup, setPopup] = useState({ show: false, type: "success", message: "" });
  const [confirmPopup, setConfirmPopup] = useState({ show: false, action: null, message: "", params: null });
  const [loading, setLoading] = useState(false);

  // =========================
  // Cargar opciones
  // =========================
  useEffect(() => { fetchOpciones(); }, []);

  const fetchOpciones = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/opciones`);
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data = await res.json();
      setOpciones(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error cargando opciones:", err);
      showPopupFunc("error", "No se pudieron cargar las opciones. Revisa el backend.");
    } finally {
      setLoading(false);
    }
  };

  const filteredOpciones = useMemo(() => {
    if (filterStatus === "TODOS") return opciones;
    return opciones.filter(o => o.estado_registro === filterStatus);
  }, [opciones, filterStatus]);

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
    fetchOpciones();
  };

  const handleCancelAction = () => {
    setConfirmPopup({ show: false, message: "", action: null, params: null });
  };

  // =========================
  // CRUD Opciones
  // =========================
  const handleAddOpcionClick = () => {
    setFormDefaults({ nombre: "", url_menu: "", descripcion: "", estado_registro: "ACTIVO" });
    setIsEditing(false); setEditingId(null); setShowForm(true);
  };

  const handleEditOpcion = (id) => {
    const o = opciones.find(o => o.id_opcion_menu === id);
    if (!o) return;
    setFormDefaults({
      nombre: o.nombre || "",
      url_menu: o.url_menu || "",
      descripcion: o.descripcion || "",
      estado_registro: o.estado_registro || "ACTIVO",
    });
    setIsEditing(true); setEditingId(id); setShowForm(true);
  };

  const handleSaveOpcion = async (data) => {
    const method = isEditing ? "PUT" : "POST";
    const url = isEditing ? `${API_URL}/opciones/${editingId}` : `${API_URL}/opciones/`;
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || result.msg || "Error guardando opción");
      }
      await fetchOpciones();
      setShowForm(false); setEditingId(null); setIsEditing(false);
      showPopupFunc("success", isEditing ? "Opción actualizada con éxito" : "Opción registrada con éxito");
    } catch (err) {
      showPopupFunc("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handleDeactivateOpcion = async (id) => {
    try {
      const res = await fetch(`${API_URL}/opciones/${id}`, { method: "DELETE" });
      const data = await res.json();
      setOpciones(prev => prev.map(o => o.id_opcion_menu === id ? { ...o, estado_registro: "INACTIVO" } : o));
      showPopupFunc("warning", data.msg || "Opción desactivada correctamente", false);
    } catch (err) {
      showPopupFunc("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handleActivateOpcion = async (id) => {
    try {
      const res = await fetch(`${API_URL}/opciones/${id}/activar`, { method: "PUT" });
      const data = await res.json();
      setOpciones(prev => prev.map(o => o.id_opcion_menu === id ? { ...o, estado_registro: "ACTIVO" } : o));
      showPopupFunc("success", data.msg || "Opción activada correctamente", false);
    } catch (err) {
      showPopupFunc("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handlePermanentDeleteOpcion = async (id) => {
    try {
      const res = await fetch(`${API_URL}/opciones/${id}/delete`, { method: "DELETE" });
      const data = await res.json();
      setOpciones(prev => prev.filter(o => o.id_opcion_menu !== id));
      showPopupFunc("error", data.msg || "Opción eliminada permanentemente 🗑️", false);
    } catch (err) {
      showPopupFunc("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  // =========================
  // Formulario y tabla
  // =========================
  const fieldsForm = useMemo(() => [
    { name: "nombre", label: "Nombre de la Opción", placeholder: "Ej: Reportes", icon: <FaClipboardList />, rules: { required: "Requerido" , minLength: { value: 4, message: "Debe tener al menos 4 caracteres" }} },
    { name: "url_menu", label: "URL del Menú", placeholder: "/reportes", icon: <FaLink />, rules: { required: "Requerido" } },
    { name: "descripcion", label: "Descripción", placeholder: "Descripción de la opción", icon: <FaAlignLeft />, type: "textarea", rules: { required: "Requerido", maxLength: { value: 500, message: "Máximo 500 caracteres" }} },
  ], []);

  const opcionColumns = [
    { label: "Nombre", field: "nombre" },
    { label: "URL", field: "url_menu" },
    { label: "Descripción", field: "descripcion" },
    { label: "Status", field: "estado_registro" },
  ];

  const tableActions = [
    {
      icon: (row) => row.estado_registro === "ACTIVO" ? <FaBan className="text-red-500 cursor-pointer" /> : <FaPlus className="text-green-500 cursor-pointer" />,
      onClick: (row) =>
        row.estado_registro === "ACTIVO"
          ? requestConfirmation("¿Desea desactivar esta opción?", handleDeactivateOpcion, row.id_opcion_menu)
          : requestConfirmation("¿Desea reactivar esta opción?", handleActivateOpcion, row.id_opcion_menu),
    },
    {
      icon: (row) => row.estado_registro === "ACTIVO" ? <FaEdit className="text-blue-500 cursor-pointer" /> : <FaTrash className="text-gray-700 cursor-pointer" />,
      onClick: (row) =>
        row.estado_registro === "ACTIVO"
          ? handleEditOpcion(row.id_opcion_menu)
          : requestConfirmation("¿Eliminar esta opción permanentemente?", handlePermanentDeleteOpcion, row.id_opcion_menu),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Opciones</h2>
        <Button onClick={handleAddOpcionClick} icon={<FaPlus />}>Agregar Opción</Button>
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
        <p className="text-center text-gray-500 py-4">Cargando opciones...</p>
      ) : (
        <div className="max-h-[600px] overflow-y-auto pr-2">
        <DataTable
          data={filteredOpciones}
          columns={opcionColumns}
          actions={tableActions.map(a => ({
            icon: (row) => a.icon(row),
            onClick: (row) => a.onClick(row),
          }))}
        />
        </div>
      )}

      {showForm && (
        <PlantillaForm
          title="Opción"
          fields={fieldsForm}
          defaultValues={formDefaults}
          isEditing={isEditing}
          onSubmit={handleSaveOpcion}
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
