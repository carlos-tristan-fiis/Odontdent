import { useEffect, useState, useMemo, useRef } from "react";
import { FaSearch, FaSyncAlt, FaClock } from "react-icons/fa";
import axios from "axios";
import { getUsuarioActual } from "../services/authService";
import { obtenerCitasPorDoctor, actualizarCita } from "../services/citaService";
import { getPacienteById } from "../services/pacienteService";

// util: convertir hora a minutos para ordenar
const horaToMinutes = (h) => {
  if (!h) return 0;
  if (h instanceof Date) return h.getHours() * 60 + h.getMinutes();
  const str = String(h);
  if (str.includes("T")) {
    const timePart = str.split("T")[1] || "";
    const hhmm = timePart.split(":");
    if (hhmm.length >= 2) return parseInt(hhmm[0], 10) * 60 + parseInt(hhmm[1], 10);
  }
  const parts = str.split(":").map(Number);
  if (parts.length >= 2) return parts[0] * 60 + parts[1];
  return 0;
};

const mostrarHHMM = (h) => {
  if (!h) return "";
  if (h instanceof Date) return `${String(h.getHours()).padStart(2, "0")}:${String(h.getMinutes()).padStart(2, "0")}`;
  const s = String(h);
  if (s.includes("T")) {
    const t = s.split("T")[1] || "";
    const hhmm = t.split(":");
    if (hhmm.length >= 2) return `${hhmm[0].padStart(2, "0")}:${hhmm[1].padStart(2, "0")}`;
  }
  const parts = s.split(":");
  if (parts.length >= 2) return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
  return s;
};

const hoyYYYYMMDD = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function Agenda() {
  const usuario = getUsuarioActual();
  const [doctorId, setDoctorId] = useState(null);
  const [citas, setCitas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterEstado, setFilterEstado] = useState("TODOS");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCita, setSelectedCita] = useState(null);
  const [showPanel, setShowPanel] = useState(false);
  const [realTime, setRealTime] = useState(false);
  const [pacienteDetalle, setPacienteDetalle] = useState(null);
  const [evolucionText, setEvolucionText] = useState("");
  const [adjuntoFile, setAdjuntoFile] = useState(null);
  const pollRef = useRef(null);

  // Resolver doctor: si el usuario ya tiene id_doctor, usarlo; si no, fallback a /api/doctores
  useEffect(() => {
    let mounted = true;

    if (!usuario) return;

    // caso ideal: token/session incluye id_doctor
    if (usuario.id_doctor) {
      setDoctorId(Number(usuario.id_doctor));
      return;
    }

    const resolveDoctor = async () => {
      try {
        const base = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
        const res = await fetch(`${base}/doctores`);
        const list = await res.json();
        if (!mounted) return;
        if (Array.isArray(list)) {
          const found = list.find(d => Number(d.id_usuario) === Number(usuario.id_usuario));
          if (found) setDoctorId(found.id_doctor || found.id);
        }
      } catch (err) {
        console.warn("No se pudo resolver doctor por usuario:", err);
      }
    };

    resolveDoctor();
    return () => { mounted = false; };
  }, [usuario]);

  // Traer citas del doctor usando tu servicio frontend
  const fetchCitas = async () => {
    if (!doctorId) return;
    setLoading(true);
    try {
      const data = await obtenerCitasPorDoctor(Number(doctorId)); // usa tu servicio
      // Normalizar la respuesta para asegurar campos esperados
      const map = (Array.isArray(data) ? data : []).map(c => ({
        ...c,
        id_cita: c.id_cita ?? c.id,
        // paciente puede venir como objeto o string; homogeneizar a objeto {nombre, dni, id_paciente}
        paciente: (c.paciente && typeof c.paciente === "object") ? c.paciente
                 : (c.paciente && typeof c.paciente === "string") ? { nombre: c.paciente, dni: c.paciente_dni || c.dni } 
                 : (c.paciente ? c.paciente : {}),
      }));
      setCitas(map);
    } catch (err) {
      console.error("Error al obtener citas:", err);
      setCitas([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCitas(); }, [doctorId]);

  // Polling si realTime está activado
  useEffect(() => {
    if (!realTime) {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }
    pollRef.current = setInterval(() => { fetchCitas(); }, 10000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [realTime, doctorId]);

  // Filtrar citas para el día actual y aplicar búsqueda/estado
  const citasHoyFiltradas = useMemo(() => {
    const hoy = hoyYYYYMMDD();
    return (citas || []).filter(c => {
      // fecha que devuelve tu API: c.fecha_cita (to_dict -> YYYY-MM-DD)
      const fecha = String(c.fecha_cita || c.fecha || "").split("T")[0];
      if (!fecha || fecha !== hoy) return false;
      if (filterEstado !== "TODOS" && (c.estado || "").toUpperCase() !== filterEstado.toUpperCase()) return false;
      if (searchTerm.trim()) {
        const s = searchTerm.toLowerCase();
        const nombre = (c.paciente?.nombre || "");
        const dni = (c.paciente?.dni || c.dni || "");
        if (!nombre.toLowerCase().includes(s) && !String(dni).toLowerCase().includes(s)) return false;
      }
      return true;
    }).sort((a, b) => horaToMinutes(a.hora_cita || a.hora || a.start) - horaToMinutes(b.hora_cita || b.hora || b.start));
  }, [citas, filterEstado, searchTerm]);

  // Abrir panel lateral y cargar detalle de paciente si corresponde
  const openPanel = (cita) => {
    setSelectedCita(cita);
    setShowPanel(true);
    setEvolucionText("");
    setAdjuntoFile(null);
    if (cita.id_paciente) {
      fetchDetallePaciente(cita.id_paciente);
    } else if (cita.paciente && cita.paciente.id_paciente) {
      fetchDetallePaciente(cita.paciente.id_paciente);
    } else {
      setPacienteDetalle(null);
    }
  };

  const closePanel = () => {
    setSelectedCita(null);
    setShowPanel(false);
    setPacienteDetalle(null);
    setEvolucionText("");
    setAdjuntoFile(null);
  };

  const fetchDetallePaciente = async (id) => {
    try {
      const p = await getPacienteById(Number(id)); // usa tu servicio paciente
      setPacienteDetalle(p || null);
    } catch (err) {
      console.warn("No se pudo obtener detalle de paciente:", err);
      setPacienteDetalle(null);
    }
  };

  const handleRefresh = async () => { await fetchCitas(); };

  // Marcar asistencia usando tu servicio actualizarCita
  const handleMarcarAsistencia = async (cita) => {
    try {
      const id = cita.id_cita || cita.id;
      await actualizarCita(id, { estado: "ASISTIDA" });
      // actualizar localmente para respuesta inmediata
      setCitas(curr => curr.map(x => (x.id_cita === id || x.id === id) ? { ...x, estado: "ASISTIDA" } : x));
      if (selectedCita && (selectedCita.id_cita === id || selectedCita.id === id)) {
        setSelectedCita(s => s ? { ...s, estado: "ASISTIDA" } : s);
      }
      alert("Asistencia marcada.");
    } catch (err) {
      console.error(err);
      alert("No se pudo actualizar la cita.");
    }
  };

  // Agregar evolución concatenando en observaciones
  const handleAgregarEvolucion = async () => {
    if (!selectedCita) return;
    if (!evolucionText.trim()) { alert("Escribe la evolución antes de guardar."); return; }
    try {
      const id = selectedCita.id_cita || selectedCita.id;
      const nuevaObs = ((selectedCita.observaciones || "") + `\n\nEvolución (${new Date().toLocaleString()}):\n${evolucionText}`).trim();
      await actualizarCita(id, { observaciones: nuevaObs });
      await fetchCitas();
      setSelectedCita(s => s ? { ...s, observaciones: nuevaObs } : s);
      setEvolucionText("");
      alert("Evolución guardada.");
    } catch (err) {
      console.error(err);
      alert("No se pudo guardar la evolución.");
    }
  };

  // Adjuntar documento: requiere endpoint backend POST /api/citas/:id/documentos (opcional)
  const handleAdjuntarDocumento = async () => {
    if (!selectedCita) return;
    if (!adjuntoFile) { alert("Selecciona un archivo para adjuntar."); return; }
    try {
      const id = selectedCita.id_cita || selectedCita.id;
      const base = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
      const url = `${base}/citas/${id}/documentos`;
      const form = new FormData();
      form.append("file", adjuntoFile);
      const token = localStorage.getItem("token");
      const res = await axios.post(url, form, {
        headers: {
          "Content-Type": "multipart/form-data",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      await fetchCitas();
      alert(res.data?.message || "Documento adjuntado correctamente");
      setAdjuntoFile(null);
    } catch (err) {
      console.error("Error al adjuntar documento:", err);
      alert("No se pudo adjuntar el documento. Verifica que exista el endpoint en el backend.");
    }
  };

  const abrirHistorialPaciente = (idPaciente) => {
    if (!idPaciente) { alert("No se encontró el ID del paciente."); return; }
    window.open(`/pacientes/${idPaciente}`, "_blank");
  };

  // Panel lateral con detalles y acciones
  const PanelDetalle = ({ cita }) => {
    if (!cita) return null;
    const paciente = pacienteDetalle || cita.paciente || {};
    return (
      <div className="fixed right-0 top-0 h-full w-[420px] bg-white shadow-lg border-l z-50 overflow-auto">
        <div className="p-4 border-b flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold">Detalle de cita</h3>
            <p className="text-sm text-gray-600">Paciente: {paciente.nombre || "Sin nombre"}</p>
          </div>
          <button onClick={closePanel} className="text-gray-600 hover:text-black">Cerrar</button>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <div className="text-xs text-gray-500">DNI</div>
            <div className="font-medium">{paciente.dni || cita.paciente?.dni || "N/A"}</div>
          </div>

          <div>
            <div className="text-xs text-gray-500">Contacto</div>
            <div className="font-medium">{paciente.correo || "No registrado"}</div>
            <div className="text-sm text-gray-500">{paciente.telefono || "No registrado"}</div>
          </div>

          <div>
            <div className="text-xs text-gray-500">Servicio</div>
            <div className="font-medium">{cita.servicio?.nombre_servicio || cita.servicio || "-"}</div>
          </div>

          <div className="flex gap-4">
            <div>
              <div className="text-xs text-gray-500">Hora inicio</div>
              <div className="font-medium">{mostrarHHMM(cita.hora_cita || cita.hora || cita.start)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Duración</div>
              <div className="font-medium">{cita.duracion_minutos ? `${cita.duracion_minutos} min` : "30 min"}</div>
            </div>
          </div>

          <div>
            <div className="text-xs text-gray-500">Estado</div>
            <div className="font-medium">{cita.estado || "PENDIENTE"}</div>
          </div>

          <div className="pt-2 border-t flex gap-2">
            <button onClick={() => handleMarcarAsistencia(cita)} className="flex-1 bg-green-600 text-white px-3 py-2 rounded">Marcar asistencia</button>
            <button onClick={() => abrirHistorialPaciente(cita.id_paciente || paciente.id_paciente)} className="flex-1 bg-gray-200 text-black px-3 py-2 rounded">Ver historial</button>
          </div>

          <div className="pt-2 border-t">
            <div className="text-xs text-gray-500">Agregar evolución</div>
            <textarea value={evolucionText} onChange={(e) => setEvolucionText(e.target.value)} className="w-full border rounded p-2 mt-2 h-24" />
            <div className="flex gap-2 mt-2">
              <button onClick={handleAgregarEvolucion} className="flex-1 bg-blue-600 text-white px-3 py-2 rounded">Guardar evolución</button>
            </div>
          </div>

          <div className="pt-2 border-t">
            <div className="text-xs text-gray-500">Adjuntar documento</div>
            <input type="file" onChange={(e) => setAdjuntoFile(e.target.files?.[0] || null)} className="mt-2" />
            <div className="flex gap-2 mt-2">
              <button onClick={handleAdjuntarDocumento} className="flex-1 bg-indigo-600 text-white px-3 py-2 rounded">Subir archivo</button>
            </div>
            <div className="text-xs text-gray-500 mt-1">Nota: El backend debe exponer POST /api/citas/:id/documentos.</div>
          </div>

          <div className="pt-2 border-t">
            <div className="text-xs text-gray-500">Observaciones</div>
            <pre className="text-sm whitespace-pre-wrap">{cita.observaciones || "Sin observaciones"}</pre>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-bold">Agenda / Mis citas</h1>
          <p className="text-sm text-gray-600">Visualiza y gestiona las citas del día.</p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={realTime} onChange={e => setRealTime(e.target.checked)} /> Actualización en tiempo real
          </label>
          <button onClick={handleRefresh} title="Refrescar" className="flex items-center gap-2 px-3 py-2 bg-white border rounded hover:bg-gray-50">
            <FaSyncAlt /> Refrescar
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded shadow-sm mb-4 flex gap-3 items-center">
        <div className="flex items-center gap-2 border rounded px-2 py-1 flex-1">
          <FaSearch />
          <input placeholder="Buscar por nombre o DNI" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="outline-none flex-1"/>
        </div>

        <select value={filterEstado} onChange={e => setFilterEstado(e.target.value)} className="border rounded px-2 py-1">
          <option value="TODOS">Todos</option>
          <option value="CONFIRMADA">Confirmada</option>
          <option value="PENDIENTE">Pendiente</option>
          <option value="RECHAZADA">Rechazada</option>
          <option value="ASISTIDA">Asistida</option>
          <option value="CANCELADA">Cancelada</option>
        </select>

        <div className="ml-auto text-sm text-gray-600 flex items-center gap-2">
          <FaClock /> {hoyYYYYMMDD()} - {citasHoyFiltradas.length} citas
        </div>
      </div>

      <div className="bg-white rounded shadow-sm divide-y">
        <div className="grid grid-cols-6 gap-2 p-3 font-semibold text-gray-700 border-b">
          <div>Hora</div>
          <div className="col-span-2">Paciente / DNI</div>
          <div>Servicio</div>
          <div>Duración</div>
          <div>Estado</div>
        </div>

        {loading ? (
          <div className="p-4 text-center">Cargando...</div>
        ) : citasHoyFiltradas.length === 0 ? (
          <div className="p-4 text-center text-gray-600">No hay citas para hoy con los filtros aplicados.</div>
        ) : (
          citasHoyFiltradas.map(c => {
            const paciente = c.paciente || {};
            const nombre = paciente.nombre || "Sin nombre";
            const dni = paciente.dni || "N/A";
            const hora = mostrarHHMM(c.hora_cita || c.hora || c.start);
            const dur = c.duracion_minutos ? `${c.duracion_minutos} min` : "30 min";
            const estado = c.estado || "PENDIENTE";

            return (
              <div key={c.id_cita || c.id} className="grid grid-cols-6 gap-2 p-3 hover:bg-gray-50 cursor-pointer items-center" onClick={() => openPanel(c)}>
                <div className="text-sm font-medium">{hora}</div>
                <div className="col-span-2">
                  <div className="font-medium">{nombre}</div>
                  <div className="text-xs text-gray-500">{dni}</div>
                </div>
                <div className="text-sm">{c.servicio?.nombre_servicio || c.servicio || "-"}</div>
                <div className="text-sm">{dur}</div>
                <div>
                  <span className={`px-2 py-1 rounded text-xs ${
                    estado.toUpperCase() === "CONFIRMADA" ? "bg-green-100 text-green-800" :
                    estado.toUpperCase() === "PENDIENTE" ? "bg-yellow-100 text-yellow-800" :
                    estado.toUpperCase() === "RECHAZADA" ? "bg-red-100 text-red-800" :
                    estado.toUpperCase() === "ASISTIDA" ? "bg-blue-100 text-blue-800" :
                    "bg-gray-100 text-gray-800"
                  }`}>{estado}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showPanel && <PanelDetalle cita={selectedCita} />}
    </div>
  );
}
