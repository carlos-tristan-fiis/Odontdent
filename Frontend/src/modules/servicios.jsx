import { useState, useEffect, useMemo } from "react";
import DataTable from "../components/table";
import PlantillaForm from "../components/plantillaform";
import Button from "../components/button";
import StatusPopup from "../components/statuspopup";
import ConfirmPopup from "../components/confirmpopup";
import { FaEdit, FaBan, FaCog, FaTrash, FaPlus, FaAlignLeft, FaDollarSign } from "react-icons/fa";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function Servicios() {
  const [servicios, setServicios] = useState([]);
  const [filterStatus, setFilterStatus] = useState("ACTIVO");
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formDefaults, setFormDefaults] = useState({});
  const [popup, setPopup] = useState({ show: false, type: "success", message: "" });
  const [confirmPopup, setConfirmPopup] = useState({ show: false, action: null, message: "", params: null });
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchServicios(); }, []);

  const fetchServicios = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/servicios/`);
      if (!res.ok) throw new Error("Error cargando servicios");
      const data = await res.json();
      setServicios(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error cargando servicios:", err);
      showPopup("error", "No se pudieron cargar los servicios. Verifica el backend.");
    } finally {
      setLoading(false);
    }
  };

  const filteredServicios = useMemo(() => {
    if (filterStatus === "TODOS") return servicios;
    return servicios.filter(s => s.estado === filterStatus);
  }, [servicios, filterStatus]);

  const showPopup = (type, message, autoClose = true, duration = 3000) => {
    setPopup({ show: true, type, message });
    if (autoClose) setTimeout(() => setPopup({ show: false }), duration);
  };

  const requestConfirmation = (message, action, params = null) => {
    setConfirmPopup({ show: true, message, action, params });
  };

  const handleConfirmAction = async () => {
    if (confirmPopup.action) await confirmPopup.action(confirmPopup.params);
    setConfirmPopup({ show: false, message: "", action: null, params: null });
    fetchServicios();
  };

  const handleCancelAction = () => {
    setConfirmPopup({ show: false, message: "", action: null, params: null });
  };

  const handleDeleteServicio = async (id) => {
    try {
      const res = await fetch(`${API_URL}/servicios/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error desactivando servicio");
      setServicios(prev => prev.map(s => s.id_servicio === id ? { ...s, estado: "INACTIVO" } : s));
      showPopup("warning", data.msg || "Servicio desactivado");
    } catch (err) {
      showPopup("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handleActivateServicio = async (id) => {
    try {
      const res = await fetch(`${API_URL}/servicios/${id}/activar`, { method: "PUT" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error activando servicio");
      setServicios(prev => prev.map(s => s.id_servicio === id ? { ...s, estado: "ACTIVO" } : s));
      showPopup("success", data.msg || "Servicio reactivado");
    } catch (err) {
      showPopup("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handlePermanentDeleteServicio = async (id) => {
    try {
      const res = await fetch(`${API_URL}/servicios/${id}/delete`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error eliminando servicio");
      setServicios(prev => prev.filter(s => s.id_servicio !== id));
      showPopup("error", data.msg || "Servicio eliminado permanentemente 🧹", false);
    } catch (err) {
      showPopup("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handleAddServicioClick = () => {
    setFormDefaults({ nombre_servicio: "", descripcion_servicio: "", precio: ""});
    setIsEditing(false);
    setEditingId(null);
    setShowForm(true);
  };

  const handleEditServicio = (id) => {
    const s = servicios.find(s => s.id_servicio === id);
    if (!s) return;
    setFormDefaults({
      nombre_servicio: s.nombre_servicio,
      descripcion_servicio: s.descripcion_servicio || "",
      precio: s.precio,
    });
    setIsEditing(true);
    setEditingId(id);
    setShowForm(true);
  };

  const handleSaveServicio = async (data) => {
    try {
      if (!data.nombre_servicio || data.precio === undefined) {
        showPopup("error", "Nombre y precio son obligatorios", false);
        return;
      }

      const payload = {
        ...data,
        precio: parseFloat(data.precio),
        estado: data.estado ? data.estado.toUpperCase() : "ACTIVO",
      };

      const method = isEditing ? "PUT" : "POST";
      const url = isEditing
        ? `${API_URL}/servicios/${editingId}`
        : `${API_URL}/servicios/`;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || result.msg || "Error guardando servicio");

      await fetchServicios();
      setShowForm(false);
      setEditingId(null);
      setIsEditing(false);
      showPopup("success", isEditing ? "Servicio actualizado con éxito" : "Servicio registrado con éxito");
    } catch (err) {
      showPopup("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const fieldsForm = useMemo(() => [
    {
      name: "nombre_servicio",
      label: "Nombre del Servicio",
      placeholder: "Ej: Limpieza dental",
      icon: <FaCog  />,
      rules: { required: "Requerido" },
    },
    {
      name: "precio",
      label: "Precio",
      placeholder: "Ej: 50.00",
      icon: <FaDollarSign />,
      type: "number",
      rules: {
        required: "Requerido",
        min: { value: 0, message: "Debe ser mayor a 0" },
      },
    },
    {
      name: "descripcion_servicio",
      label: "Descripción",
      placeholder: "Descripción del servicio",
      icon: <FaAlignLeft />,
      type: "textarea",
      rules: {
        required: "Requerido",
        maxLength: { value: 500, message: "Máximo 500 caracteres" },
      },
    },
  ], []);

  const serviceColumns = [
    { label: "Nombre", field: "nombre_servicio" },
    { label: "Descripción", field: "descripcion_servicio" },
    { label: "Precio", field: "precio", render: (value) => `S/.${parseFloat(value).toFixed(2)}` },
    { label: "Status", field: "estado" },
  ];

  const tableActions = [
    {
      icon: (row) => row.estado === "ACTIVO" ? <FaBan className="text-red-500 cursor-pointer" /> : <FaPlus className="text-green-500 cursor-pointer" />,
      onClick: (row) =>
        row.estado === "ACTIVO"
          ? requestConfirmation("¿Desea desactivar este servicio?", handleDeleteServicio, row.id_servicio)
          : requestConfirmation("¿Desea reactivar este servicio?", handleActivateServicio, row.id_servicio),
    },
    {
      icon: (row) => row.estado === "ACTIVO" ? <FaEdit className="text-blue-500 cursor-pointer" /> : <FaTrash className="text-gray-700 cursor-pointer" />,
      onClick: (row) =>
        row.estado === "ACTIVO"
          ? handleEditServicio(row.id_servicio)
          : requestConfirmation("¿Eliminar este servicio permanentemente?", handlePermanentDeleteServicio, row.id_servicio),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Servicios</h2>
        <Button onClick={handleAddServicioClick} icon={<FaPlus />}>Agregar Servicio</Button>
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
        <p className="text-left text-gray-500 py-4">Cargando servicios...</p>
      ) : (
        // 📌 SCROLLBAR AGREGADO AQUÍ
        <div className="max-h-[600px] overflow-y-auto pr-2">
          <DataTable
            data={filteredServicios}
            columns={serviceColumns}
            actions={tableActions.map(a => ({
              icon: (row) => a.icon(row),
              onClick: (row) => a.onClick(row),
            }))}
          />
        </div>
      )}

      {showForm && (
        <PlantillaForm
          title="Servicio"
          fields={fieldsForm}
          defaultValues={formDefaults}
          isEditing={isEditing}
          onSubmit={handleSaveServicio}
          onCancel={() => setShowForm(false)}
        />
      )}

      {popup.show && <StatusPopup type={popup.type} message={popup.message} onClose={() => setPopup({ show: false })} />}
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
