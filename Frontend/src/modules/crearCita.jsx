import { useEffect, useState } from "react";
import { getUsuarioActual } from "../services/authService";
import { fetchDoctores } from "../services/doctorService";
import { fetchServicios } from "../services/servicioService";
import { crearCita, obtenerDisponibilidadDoctor } from "../services/citaService";
import StatusPopup from "../components/statuspopup";

export default function CrearCita() {
  const usuario = getUsuarioActual();
  const idUsuario = usuario?.id_usuario;

  const [servicios, setServicios] = useState([]);
  const [doctores, setDoctores] = useState([]);
  const [fechasDisponibles, setFechasDisponibles] = useState([]);
  const [horariosDisponibles, setHorariosDisponibles] = useState([]);

  // estado para mostrar mensajes (StatusPopup)
  const [popup, setPopup] = useState({ show: false, type: "success", title: "", message: "" });

  const initialFormState = {
    id_servicio: "",
    id_doctor: "",
    fecha_cita: "",
    hora_cita: "",
    observaciones: "",
  };

  const [formData, setFormData] = useState(initialFormState);
  const [loading, setLoading] = useState(false);

  // helper: devuelve string YYYY-MM-DD de hoy (local)
  const getTodayString = () => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  // helper: normaliza "HH:MM" o "HH:MM:SS" -> "HH:MM"
  const normalizeToHHMM = (h) => {
    if (!h) return "";
    const parts = String(h).split(":");
    if (parts.length >= 2) return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
    return h;
  };

  // helper: convierte "HH:MM" a minutos desde medianoche
  const hhmmToMinutes = (hhmm) => {
    if (!hhmm) return null;
    const [hh, mm] = hhmm.split(":").map((p) => Number(p));
    if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
    return hh * 60 + mm;
  };

  // helper: devuelve el siguiente slot de media hora (ej: si son 14:12 -> 14:30, si 14:30 -> 15:00)
  const nextHalfHourHHMM = () => {
    const now = new Date();
    const minutes = now.getMinutes();
    const add = minutes === 0 ? 30 : minutes <= 30 ? 30 - minutes : 60 - minutes;
    const next = new Date(now.getTime() + add * 60000);
    const hh = String(next.getHours()).padStart(2, "0");
    const mm = String(next.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  };

  // cargar servicios y doctores
  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [serviciosRes, doctoresRes] = await Promise.all([fetchServicios(), fetchDoctores()]);
        setServicios(serviciosRes || []);
        setDoctores(doctoresRes || []);
      } catch (error) {
        console.error("Error al cargar datos:", error);
        setPopup({
          show: true,
          type: "error",
          title: "Error al cargar datos",
          message: "No se pudieron cargar servicios o doctores.",
        });
      }
    };
    cargarDatos();
  }, []);

  // cargar disponibilidad cuando cambia el doctor
  useEffect(() => {
    const cargarDisponibilidad = async () => {
      if (!formData.id_doctor) {
        setFechasDisponibles([]);
        setHorariosDisponibles([]);
        setFormData((prev) => ({ ...prev, fecha_cita: "", hora_cita: "" }));
        return;
      }

      try {
        const res = await obtenerDisponibilidadDoctor(formData.id_doctor);
        // res?.fechas expected: [{ fecha: "YYYY-MM-DD", horarios: ["HH:MM", ...] }, ...]
        const fechasRaw = Array.isArray(res?.fechas) ? res.fechas : [];

        // No confiar en new Date("YYYY-MM-DD") -> puede causar shift por UTC.
        // Convertimos cada fecha en objeto con label seguro y mantenemos horarios.
        const fechasProcesadas = fechasRaw.map((f) => {
          const parts = String(f.fecha).split("-");
          const y = Number(parts[0]);
          const m = Number(parts[1]) - 1;
          const d = Number(parts[2]);
          const localDate = new Date(y, m, d); // crea fecha en zona local
          const label = localDate.toLocaleDateString("es-ES", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          });
          // Normallizar horarios a "HH:MM"
          const horarios = (Array.isArray(f.horarios) ? f.horarios : []).map((h) => normalizeToHHMM(h));
          return { fecha: f.fecha, label, horarios };
        });

        setFechasDisponibles(fechasProcesadas || []);
        setHorariosDisponibles([]);
        setFormData((prev) => ({ ...prev, fecha_cita: "", hora_cita: "" }));
      } catch (error) {
        console.error("Error al cargar disponibilidad:", error);
        setPopup({
          show: true,
          type: "error",
          title: "Error",
          message: "No se pudo cargar la disponibilidad del doctor.",
        });
      }
    };
    cargarDisponibilidad();
  }, [formData.id_doctor]);

  // actualizar horarios cuando cambia la fecha seleccionada
  useEffect(() => {
    if (!formData.fecha_cita) {
      setHorariosDisponibles([]);
      setFormData((prev) => ({ ...prev, hora_cita: "" }));
      return;
    }

    // buscar la fecha en fechasDisponibles (que ahora tiene label y horarios normalizados)
    const fechaSeleccionadaObj = fechasDisponibles.find((f) => f.fecha === formData.fecha_cita);
    let horarios = fechaSeleccionadaObj?.horarios ? [...fechaSeleccionadaObj.horarios] : [];

    // si la fecha seleccionada es hoy, filtrar horarios anteriores al siguiente slot de media hora
    const todayStr = getTodayString();
    if (formData.fecha_cita === todayStr) {
      const limite = nextHalfHourHHMM(); // "HH:MM"
      const limiteMin = hhmmToMinutes(limite);
      horarios = horarios.filter((h) => {
        const m = hhmmToMinutes(normalizeToHHMM(h));
        return m !== null && m >= limiteMin;
      });
    }

    setHorariosDisponibles(horarios);
    setFormData((prev) => ({ ...prev, hora_cita: "" }));
  }, [formData.fecha_cita, fechasDisponibles]);

  // manejo de inputs
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // enviar formulario para crear cita
  const handleSubmit = async () => {
    if (!formData.id_servicio || !formData.id_doctor || !formData.fecha_cita || !formData.hora_cita) {
      setPopup({
        show: true,
        type: "error",
        title: "Campos incompletos",
        message: "Por favor, completa todos los campos obligatorios.",
      });
      return;
    }

    // Asegurar que la hora enviada está en formato HH:MM:SS
    const horaEnviada = normalizeToHHMM(formData.hora_cita) + ":00";

    const citaData = {
      id_usuario: idUsuario,
      id_servicio: Number(formData.id_servicio),
      id_doctor: Number(formData.id_doctor),
      fecha_cita: formData.fecha_cita, // ya es YYYY-MM-DD del endpoint
      hora_cita: horaEnviada,
      observaciones: formData.observaciones,
      estado: "PENDIENTE",
    };

    try {
      setLoading(true);
      const response = await crearCita(citaData);

      // mostrar popup de éxito
      setPopup({
        show: true,
        type: "success",
        title: "Cita registrada",
        message: "Cita registrada correctamente.",
      });
      console.log("Cita creada:", response);

      // limpiar formulario
      setFormData({
        id_servicio: "",
        id_doctor: "",
        fecha_cita: "",
        hora_cita: "",
        observaciones: "",
      });

      setFechasDisponibles([]);
      setHorariosDisponibles([]);
    } catch (error) {
      const data = error.response?.data;
      if (data?.error === "Horario no disponible") {
        const sugerencias = data?.alternativas || [];
        setPopup({
          show: true,
          type: "error",
          title: "Horario no disponible",
          message: `${data.error}. Horarios sugeridos: ${sugerencias.length ? sugerencias.join(", ") : "ninguno disponible"}`,
        });
      } else {
        setPopup({
          show: true,
          type: "error",
          title: "Error",
          message: data?.error || "Error al registrar la cita.",
        });
      }
      console.error("Error al crear cita:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-start justify-center p-5 mt-5">
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full overflow-hidden grid md:grid-cols-[1fr_1.5fr]">
        {/* SIDEBAR */}
        <div className="bg-gradient-to-b from-blue-600 to-blue-700 text-white p-10">
          <h1 className="text-3xl font-semibold mb-5 leading-tight">Sistema de Gestión de Citas Médicas</h1>
          <p className="text-sm leading-relaxed opacity-95 mb-8">
            Complete el formulario con sus datos personales y preferencias de horario. Nos pondremos en contacto para confirmar su cita.
          </p>

          <ul className="space-y-4 mt-10">
            <li className="pb-3 border-b border-white/20 text-sm opacity-90">Atención de Lunes a Domingo</li>
            <li className="pb-3 border-b border-white/20 text-sm opacity-90">Horario: 9:00 AM - 6:00 PM</li>
            <li className="text-sm opacity-90">odontdent51@gmail.com</li>
          </ul>
        </div>

        {/* FORMULARIO */}
        <div className="p-10">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">Datos de la Cita</h2>
            <p className="text-sm text-gray-600">Todos los campos son obligatorios</p>
          </div>

          <div className="space-y-5">
            <div className="grid md:grid-cols-2 gap-5">
              {/* Servicio */}
              <div>
                <label className="block text-xs font-medium text-gray-700 uppercase tracking-wide mb-2">Servicio Médico</label>
                <select
                  name="id_servicio"
                  value={formData.id_servicio}
                  onChange={handleChange}
                  className="w-full px-3 py-3 border-2 border-blue-100 rounded-lg bg-blue-50 focus:border-blue-600 transition-all cursor-pointer"
                >
                  <option value="">Seleccionar servicio</option>
                  {servicios.map((s) => (
                    <option key={s.id_servicio} value={s.id_servicio}>
                      {s.nombre_servicio}
                    </option>
                  ))}
                </select>
              </div>

              {/* Doctor */}
              <div>
                <label className="block text-xs font-medium text-gray-700 uppercase tracking-wide mb-2">Médico Especialista</label>
                <select
                  name="id_doctor"
                  value={formData.id_doctor}
                  onChange={handleChange}
                  className="w-full px-3 py-3 border-2 border-blue-100 rounded-lg bg-blue-50 focus:border-blue-600 transition-all cursor-pointer"
                >
                  <option value="">Seleccionar médico</option>
                  {doctores.map((d) => (
                    <option key={d.id_doctor} value={d.id_doctor}>
                      {d.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {/* Fecha */}
              <div>
                <label className="block text-xs font-medium text-gray-700 uppercase tracking-wide mb-2">Fecha Preferida</label>
                <select
                  name="fecha_cita"
                  value={formData.fecha_cita}
                  onChange={handleChange}
                  disabled={!fechasDisponibles.length}
                  className="w-full px-3 py-3 border-2 border-blue-100 rounded-lg bg-blue-50 focus:border-blue-600 disabled:opacity-50 cursor-pointer"
                >
                  <option value="">Seleccionar fecha</option>
                  {fechasDisponibles.map((f) => (
                    <option key={f.fecha} value={f.fecha}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hora */}
              <div>
                <label className="block text-xs font-medium text-gray-700 uppercase tracking-wide mb-2">Horario Disponible</label>
                <select
                  name="hora_cita"
                  value={formData.hora_cita}
                  onChange={handleChange}
                  disabled={!horariosDisponibles.length}
                  className="w-full px-3 py-3 border-2 border-blue-100 rounded-lg bg-blue-50 focus:border-blue-600 disabled:opacity-50 cursor-pointer"
                >
                  <option value="">Seleccionar hora</option>
                  {horariosDisponibles.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Observaciones */}
            <div>
              <label className="block text-xs font-medium text-gray-700 uppercase tracking-wide mb-2">Motivo de Consulta / Observaciones</label>
              <textarea
                name="observaciones"
                value={formData.observaciones}
                onChange={handleChange}
                rows="4"
                placeholder="Describa brevemente el motivo de su consulta..."
                className="w-full px-3 py-3 border-2 border-blue-100 rounded-lg bg-blue-50 focus:border-blue-600 transition-all"
              />
            </div>

            {/* Botón */}
            <button
              onClick={handleSubmit}
              disabled={loading}
              className={`w-full py-3 rounded-lg font-semibold text-white text-base transition-all mt-3 ${
                loading ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 hover:-translate-y-0.5 hover:shadow-lg"
              }`}
            >
              {loading ? "Registrando..." : "Confirmar Reserva"}
            </button>
          </div>
        </div>
      </div>

      {/* StatusPopup para mostrar mensajes */}
      {popup.show && (
        <StatusPopup
          type={popup.type}
          title={popup.title}
          message={popup.message}
          onClose={() => setPopup((p) => ({ ...p, show: false }))}
        />
      )}
    </div>
  );
}
