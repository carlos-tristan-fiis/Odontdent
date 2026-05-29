// src/modules/personal.jsx
import { useState, useEffect, useMemo } from "react";
import DataTable from "../components/table";
import PlantillaForm from "../components/plantillaform";
import Button from "../components/button";
import StatusPopup from "../components/statuspopup";
import ConfirmPopup from "../components/confirmpopup";
import {
  FaEdit,
  FaBan,
  FaTrash,
  FaUserPlus,
  FaUser,
  FaLock,
  FaUserShield,
  FaEnvelope,
  FaPhone,
  FaIdCard,
  FaCalendarAlt,
} from "react-icons/fa";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function Personal() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [filterStatus, setFilterStatus] = useState("ACTIVO");
  const [loading, setLoading] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formDefaults, setFormDefaults] = useState({});

  const [popup, setPopup] = useState({ show: false, type: "success", message: "" });
  const [confirmPopup, setConfirmPopup] = useState({ show: false, action: null, message: "", params: null });

  const today = new Date().toISOString().split("T")[0];
  const ALLOWED_ROLES = [1, 3, 4];

  const [showDoctorFields, setShowDoctorFields] = useState(false);

  useEffect(() => {
    fetchUsuarios();
    fetchRoles();
    fetchEspecialidades();
  }, []);

  const fetchUsuarios = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/usuarios`);
      const data = await res.json();

      const filtered = Array.isArray(data)
        ? data.filter((u) => ALLOWED_ROLES.includes(u.id_rol)).map((u) => ({ ...u, fecha_nacimiento: u.fecha_nacimiento || "" }))
        : [];

      setUsers(filtered);
    } catch (err) {
      console.error("Error cargando usuarios:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const res = await fetch(`${API_URL}/roles`);
      const data = await res.json();

      const filtered = Array.isArray(data)
        ? data.filter((r) => ALLOWED_ROLES.includes(r.id_rol))
        : [];

      setRoles(filtered);
    } catch (err) {
      console.error("Error cargando roles:", err);
    }
  };

  const fetchEspecialidades = async () => {
    try {
      const res = await fetch(`${API_URL}/especialidades`);
      const data = await res.json();
      setEspecialidades(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn("No se pudo cargar especialidades:", err);
      setEspecialidades([]);
    }
  };

  const filteredUsers = useMemo(() => {
    if (filterStatus === "TODOS") return users;
    return users.filter((u) => u.estado_registro === filterStatus);
  }, [users, filterStatus]);

  const showPopup = (type, message, autoClose = true, duration = 3000) => {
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
    fetchUsuarios();
  };

  const handleCancelAction = () => {
    setConfirmPopup({ show: false, message: "", action: null, params: null });
  };

  const handleDeleteUser = async (id) => {
    try {
      const res = await fetch(`${API_URL}/usuarios/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al desactivar usuario");

      setUsers((prev) =>
        prev.map((u) => (u.id_usuario === id ? { ...u, estado_registro: "INACTIVO" } : u))
      );
      showPopup("warning", data.msg || "Usuario desactivado correctamente", false);
    } catch (err) {
      showPopup("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handleActivateUser = async (id) => {
    try {
      const res = await fetch(`${API_URL}/usuarios/${id}/activar`, { method: "PUT" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al activar usuario");

      setUsers((prev) =>
        prev.map((u) => (u.id_usuario === id ? { ...u, estado_registro: "ACTIVO" } : u))
      );
      showPopup("success", data.msg || "Usuario reactivado correctamente", false);
    } catch (err) {
      showPopup("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handlePermanentDeleteUser = async (id) => {
    try {
      const res = await fetch(`${API_URL}/usuarios/${id}/delete`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.msg || "Error eliminando usuario");

      setUsers((prev) => prev.filter((u) => u.id_usuario !== id));
      showPopup("error", data.msg || "Usuario eliminado permanentemente", false);
    } catch (err) {
      showPopup("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handleAddUserClick = () => {
    setFormDefaults({
      nombre: "",
      apellido_paterno: "",
      apellido_materno: "",
      dni: "",
      fecha_nacimiento: "",
      correo: "",
      password: "",
      telefono: "",
      id_rol: "",
      horario_inicio: "",
      horario_fin: "",
      id_especialidad: "",
    });
    setIsEditing(false);
    setEditingId(null);
    setShowDoctorFields(false);
    setShowForm(true);
  };

  // helper: convertir "HH:MM" o "HH:MM:SS" a minutos
  const timeToMinutes = (t) => {
    if (!t) return null;
    const parts = String(t).split(":").map((p) => Number(p));
    if (parts.length >= 2) return parts[0] * 60 + parts[1];
    return null;
  };

  // helper: minutos a "HH:MM"
  const minutesToHHMM = (m) => {
    if (m == null) return "";
    const hh = Math.floor(m / 60).toString().padStart(2, "0");
    const mm = (m % 60).toString().padStart(2, "0");
    return `${hh}:${mm}`;
  };

  // helper: normalizar string de hora a "HH:MM"
  const normalizeTimeToHHMM = (t) => {
    if (!t) return "";
    if (typeof t !== "string") t = String(t);
    const p = t.split(":");
    if (p.length >= 2) return `${p[0].padStart(2, "0")}:${p[1].padStart(2, "0")}`;
    return t;
  };

  // derive horario (inicio, fin) a partir de los slots recibidos.
  // fin se calcula como último slot + 30 minutos para aproximar horario_fin real.
  const computeRangeFromSlots = (horarios) => {
    if (!Array.isArray(horarios) || horarios.length === 0) return { inicio: "", fin: "" };
    const mins = horarios
      .map((h) => timeToMinutes(h))
      .filter((m) => typeof m === "number" && !isNaN(m))
      .sort((a, b) => a - b);
    if (!mins.length) return { inicio: "", fin: "" };
    const inicio = minutesToHHMM(mins[0]);
    // sumar 30 minutos al último slot para obtener hora_fin aproximada
    const fin = minutesToHHMM(mins[mins.length - 1] + 30);
    return { inicio, fin };
  };

  // deriveHorarioFromDisponibilidad mantiene compatibilidad con llamadas previas
  const deriveHorarioFromDisponibilidad = (disponibilidad) => {
    try {
      if (!disponibilidad || !Array.isArray(disponibilidad.fechas)) return { inicio: "", fin: "" };
      // juntar todos los slots de todas las fechas
      const allSlots = [];
      disponibilidad.fechas.forEach((f) => {
        (f.horarios || []).forEach((h) => allSlots.push(h));
      });
      return computeRangeFromSlots(allSlots);
    } catch (err) {
      return { inicio: "", fin: "" };
    }
  };

  const handleEditUser = async (id) => {
    const u = users.find((uu) => uu.id_usuario === id);
    if (!u) return;

    const defaults = {
      nombre: u.nombre || "",
      apellido_paterno: u.apellido_paterno || "",
      apellido_materno: u.apellido_materno || "",
      dni: u.dni || "",
      fecha_nacimiento: u.fecha_nacimiento || "",
      correo: u.correo || "",
      password: "",
      telefono: u.telefono || "",
      id_rol: u.id_rol || "",
      horario_inicio: "",
      horario_fin: "",
      id_especialidad: "",
    };

    // If role is doctor (4) try to fill doctor fields
    if (Number(u.id_rol) === 4) {
      try {
        // fetch list of doctors (existing endpoint)
        const res = await fetch(`${API_URL}/doctores`);
        const data = await res.json();
        if (Array.isArray(data)) {
          // prefer match by id_usuario
          let found = data.find((d) => d.id_usuario && Number(d.id_usuario) === Number(u.id_usuario));

          // fallback: match by name (case-insensitive contains)
          if (!found) {
            const uname = (u.nombre || "").toLowerCase();
            found = data.find((d) => {
              const dname = (d.nombre || "").toLowerCase();
              return (dname && dname.includes(uname)) || (uname && uname.includes(dname));
            });
          }

          if (found) {
            // try to read horario_inicio/horario_fin directly from doctor object
            const hIniRaw = found.horario_inicio || found.horarioInicio || found.horario_inicio_str || found.horario;
            const hFinRaw = found.horario_fin || found.horarioFin || found.horario_fin_str || found.horario_end || found.horario;

            const hIni = normalizeTimeToHHMM(hIniRaw);
            const hFin = normalizeTimeToHHMM(hFinRaw);

            if (hIni) defaults.horario_inicio = hIni;

            if (hFin) {
              // use direct horario_fin if present
              defaults.horario_fin = hFin;
            } else {
              // fallback: infer from disponibilidad endpoint and add interval
              try {
                const idDoctor = found.id_doctor || found.id;
                if (idDoctor) {
                  const rDisp = await fetch(`${API_URL}/doctores/${idDoctor}/disponibilidad`);
                  const dispJson = await rDisp.json();
                  const { inicio, fin } = deriveHorarioFromDisponibilidad(dispJson);
                  defaults.horario_inicio = defaults.horario_inicio || inicio;
                  defaults.horario_fin = fin;
                }
              } catch (err) {
                console.warn("No se pudo inferir horarios desde disponibilidad:", err);
              }
            }

            // fill specialty if available
            defaults.id_especialidad =
              found.id_especialidad ||
              (found.especialidad
                ? (especialidades.find((e) => e.nombre_especialidad === found.especialidad) || {}).id_especialidad
                : "");
          }
        }
      } catch (err) {
        console.warn("No se pudieron obtener datos del doctor (no crítico):", err);
      }
    }

    setFormDefaults(defaults);
    setShowDoctorFields(Number(u.id_rol) === 4);
    setIsEditing(true);
    setEditingId(id);
    setShowForm(true);
  };

  const handleSaveUser = async (data) => {
    try {
      if (!data.dni || !data.correo || (!isEditing && !data.password)) {
        showPopup("error", "DNI, correo y contraseña son obligatorios", false);
        return;
      }

      // If doctor fields are shown, validate horarios
      if (Number(data.id_rol) === 4 || showDoctorFields) {
        const hi = data.horario_inicio;
        const hf = data.horario_fin;
        // require both horarios
        if (!hi || !hf) {
          showPopup("error", "Para un doctor, horario inicio y fin son obligatorios", false);
          return;
        }
        const diff = timeToMinutes(hf) - timeToMinutes(hi);
        if (diff <= 0) {
          showPopup("error", "Horario fin debe ser posterior al horario inicio", false);
          return;
        }
        if (diff < 60) {
          showPopup("error", "Debe existir al menos 60 minutos de diferencia entre inicio y fin", false);
          return;
        }
      }

      const payloadUsuario = {
        dni: data.dni,
        nombre: data.nombre,
        apellido_paterno: data.apellido_paterno,
        apellido_materno: data.apellido_materno,
        fecha_nacimiento: data.fecha_nacimiento || null,
        correo: data.correo,
        telefono: data.telefono,
      };

      if (!isEditing) {
        payloadUsuario.password = data.password;
        payloadUsuario.id_rol = Number(data.id_rol) || undefined;
      } else {
        if (data.password) payloadUsuario.password = data.password;
      }

      let usuarioResponse = null;

      if (!isEditing) {
        const res = await fetch(`${API_URL}/usuarios/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payloadUsuario),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || result.msg || "Error registrando usuario");
        usuarioResponse = result.usuario || result;

        // create doctor if role === 4
        if (Number(data.id_rol) === 4) {
          const doctorPayload = {
            id_usuario: usuarioResponse.id_usuario,
            id_especialidad: Number(data.id_especialidad),
            horario_inicio: data.horario_inicio || null,
            horario_fin: data.horario_fin || null,
            estado_disponibilidad: data.estado_disponibilidad || "DISPONIBLE",
          };

          try {
            const r2 = await fetch(`${API_URL}/doctores/`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(doctorPayload),
            });
            const res2json = await r2.json();
            if (!r2.ok) {
              console.warn("No se pudo crear doctor tras registrar usuario:", res2json);
              showPopup("warning", "Usuario creado pero no se pudo crear registro de doctor. Revisa consola.", false);
            } else {
              showPopup("success", "Usuario y doctor registrados correctamente");
            }
          } catch (err) {
            console.error("Error creando doctor:", err);
            showPopup("warning", "Usuario creado pero error al crear doctor", false);
          }
        } else {
          showPopup("success", "Usuario registrado con éxito");
        }

      } else {
        const res = await fetch(`${API_URL}/usuarios/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payloadUsuario),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || result.msg || "Error actualizando usuario");
        usuarioResponse = result.usuario || result;

        // gestionar doctor si rol seleccionado es doctor
        if (Number(data.id_rol) === 4) {
          try {
            const rDoc = await fetch(`${API_URL}/doctores`);
            const docs = await rDoc.json();

            // Prefer match by id_usuario, else fallback by name
            let found = Array.isArray(docs) ? docs.find((d) => d.id_usuario && Number(d.id_usuario) === Number(editingId)) : null;
            if (!found) {
              const uname = (data.nombre || "").toLowerCase();
              found = Array.isArray(docs)
                ? docs.find((d) => (d.nombre || "").toLowerCase().includes(uname) || uname.includes((d.nombre || "").toLowerCase()))
                : null;
            }

            if (found && found.id_doctor) {
              const updatePayload = {
                id_especialidad: Number(data.id_especialidad),
                horario_inicio: data.horario_inicio,
                horario_fin: data.horario_fin,
                estado_disponibilidad: data.estado_disponibilidad || "DISPONIBLE",
              };
              const rUp = await fetch(`${API_URL}/doctores/${found.id_doctor}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatePayload),
              });
              const upJson = await rUp.json();
              if (!rUp.ok) {
                console.warn("Error actualizando doctor:", upJson);
                showPopup("warning", "Usuario actualizado, pero no se pudo actualizar doctor", false);
              } else {
                showPopup("success", "Usuario y doctor actualizados correctamente");
              }
            } else {
              // crear doctor si no existe
              const doctorPayload = {
                id_usuario: editingId,
                id_especialidad: Number(data.id_especialidad),
                horario_inicio: data.horario_inicio || null,
                horario_fin: data.horario_fin || null,
                estado_disponibilidad: data.estado_disponibilidad || "DISPONIBLE",
              };
              const r2 = await fetch(`${API_URL}/doctores`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(doctorPayload),
              });
              const res2json = await r2.json();
              if (!r2.ok) {
                console.warn("No se pudo crear doctor al editar usuario:", res2json);
                showPopup("warning", "Usuario actualizado, pero no se pudo crear registro de doctor", false);
              } else {
                showPopup("success", "Usuario actualizado y doctor creado");
              }
            }
          } catch (err) {
            console.error("Error gestionando doctor al editar:", err);
            showPopup("warning", "Usuario actualizado, error al procesar doctor", false);
          }
        } else {
          showPopup("success", "Usuario actualizado con éxito");
        }
      }

      await fetchUsuarios();
      setShowForm(false);
      setEditingId(null);
      setIsEditing(false);
    } catch (err) {
      console.error("Error guardando usuario:", err);
      showPopup("error", `Ocurrió un error: ${err.message}`, false);
    }
  };

  const handleRoleChange = (data) => {
    setShowDoctorFields(Number(data.id_rol) === 4);
  };

  const userColumns = [
    { label: "Nombre", field: "nombre" },
    { label: "Apellido Paterno", field: "apellido_paterno" },
    { label: "Correo", field: "correo" },
    { label: "Rol", field: "rol" },
  ];

  const fieldsForm = useMemo(
    () => {
      const baseFields = [
        { name: "nombre", label: "Nombre", placeholder: "Ingrese el nombre", icon: <FaUser />, type: "text", rules: { required: "Requerido",minLength: { value: 4, message: "Debe tener al menos 4 caracteres" }, maxLength: { value: 20, message: "Debe tener menos de 20 caracteres" }} },
        { name: "apellido_paterno", label: "Apellido Paterno", placeholder: "Ingrese apellido paterno", icon: <FaUser />, type: "text", rules: { required: "Requerido",minLength: { value: 4, message: "Debe tener al menos 4 caracteres" }, maxLength: { value: 20, message: "Debe tener menos de 20 caracteres" }} },
        { name: "apellido_materno", label: "Apellido Materno", placeholder: "Ingrese apellido materno", icon: <FaUser />, type: "text", rules: { required: "Requerido",minLength: { value: 4, message: "Debe tener al menos 4 caracteres" }, maxLength: { value: 20, message: "Debe tener menos de 20 caracteres" }} },
        { name: "dni", label: "DNI", placeholder: "Ej: 12345678", icon: <FaIdCard />, type: "text", rules: { required: "Requerido", pattern: { value: /^[0-9]{8}$/, message: "Debe tener 8 dígitos" } } },
        { name: "fecha_nacimiento", label: "Fecha de Nacimiento", type: "date", icon: <FaCalendarAlt />, rules: { required: "Requerido", validate: (v) => v <= today || "La fecha no puede ser futura" } },
        { name: "correo", label: "Correo", placeholder: "correo@odontdent.com", icon: <FaEnvelope />, type: "email", rules: { required: "Requerido", pattern: { value: /\S+@\S+\.\S+/, message: "Correo inválido" }, validate: (v) => v.endsWith("@odontdent.com") || "Debe terminar en @odontdent.com" } },
        { name: "password", label: "Contraseña", type: "password", placeholder: isEditing ? "Dejar en blanco para no cambiar" : "Mínimo 6 caracteres", icon: <FaLock />, rules: isEditing ? {} : { required: "Requerido", minLength: { value: 6, message: "Mínimo 6 caracteres" } } },
        { name: "telefono", label: "Teléfono", placeholder: "Ej: 987654321", icon: <FaPhone />, type: "tel", rules: { required: "Requerido", pattern: { value: /^[0-9]{9}$/, message: "Debe tener 9 dígitos" } } },
        {
          name: "id_rol",
          label: "Rol",
          type: "select",
          options: roles
            .filter((r) => ALLOWED_ROLES.includes(r.id_rol))
            .map((r) => ({ value: r.id_rol, label: r.nombre_perfil })),
          icon: <FaUserShield />,
          rules: { required: "Debe seleccionar un rol" },
          onChange: handleRoleChange,
        },
      ];

      if (showDoctorFields) {
        baseFields.push(
          {
            name: "id_especialidad",
            label: "Especialidad",
            type: "select",
            options: especialidades.map((e) => ({ value: e.id_especialidad, label: e.nombre_especialidad })),
            icon: <FaUserShield />,
            rules: { required: "Seleccione especialidad" },
          },
          { name: "horario_inicio", label: "Horario Inicio", type: "time", icon: <FaCalendarAlt />, rules: { required: "Requerido" } },
          { name: "horario_fin", label: "Horario Fin", type: "time", icon: <FaCalendarAlt />, rules: { required: "Requerido" } }
        );
      }

      return baseFields;
    },
    [roles, isEditing, showDoctorFields, especialidades]
  );

  const tableActions = [
    {
      icon: (row) =>
        row.estado_registro === "ACTIVO"
          ? <FaBan className="text-red-500 cursor-pointer" />
          : <FaUserPlus className="text-green-500 cursor-pointer" />,
      onClick: (row) =>
        row.estado_registro === "ACTIVO"
          ? requestConfirmation("¿Desea desactivar este usuario?", handleDeleteUser, row.id_usuario)
          : requestConfirmation("¿Desea reactivar este usuario?", handleActivateUser, row.id_usuario),
    },
    {
      icon: (row) =>
        row.estado_registro === "ACTIVO"
          ? <FaEdit className="text-blue-500 cursor-pointer" />
          : <FaTrash className="text-gray-700 cursor-pointer" />,
      onClick: (row) =>
        row.estado_registro === "ACTIVO"
          ? handleEditUser(row.id_usuario)
          : requestConfirmation("¿Eliminar este usuario permanentemente?", handlePermanentDeleteUser, row.id_usuario),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Personal</h2>
        <Button onClick={handleAddUserClick} icon={<FaUserPlus />}>
          Agregar Personal
        </Button>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <label className="font-medium text-gray-700">Estado:</label>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className={`border rounded-lg px-3 py-2 ${filterStatus === "ACTIVO" ? "bg-green-300" : filterStatus === "INACTIVO" ? "bg-red-300" : "bg-gray-300"}`}
        >
          <option value="TODOS">Todos</option>
          <option value="ACTIVO">Activo</option>
          <option value="INACTIVO">Inactivo</option>
        </select>
      </div>

      {loading ? (
        <p className="text-center text-gray-500 py-4">Cargando usuarios...</p>
      ) : (
        <div className="max-h-[600px] overflow-y-auto pr-2">
          <DataTable
            data={filteredUsers}
            columns={userColumns}
            actions={tableActions.map(a => ({
              icon: (row) => a.icon(row),
              onClick: (row) => a.onClick(row),
            }))}
          />
        </div>
      )}

      {showForm && (
        <PlantillaForm
          title="Personal"
          fields={fieldsForm}
          defaultValues={formDefaults}
          isEditing={isEditing}
          onSubmit={handleSaveUser}
          onCancel={() => setShowForm(false)}
        />
      )}

      {popup.show && (
        <StatusPopup
          type={popup.type}
          title={popup.type === "success" ? "Éxito" : "Error"}
          message={popup.message}
          onClose={() => setPopup({ show: false })}
        />
      )}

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
