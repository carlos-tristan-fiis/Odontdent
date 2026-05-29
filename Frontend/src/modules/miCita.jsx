import { useEffect, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import esLocale from "@fullcalendar/core/locales/es";

import { getUsuarioActual } from "../services/authService";
import {
  obtenerCitasPorPaciente,
  obtenerDisponibilidadDoctor,
  actualizarCita,
} from "../services/citaService";

import { obtenerPacientes } from "../services/pacienteService";
import StatusPopup from "../components/statuspopup";

export default function MiCitaCalendar() {
  const [citas, setCitas] = useState([]); // eventos para FullCalendar
  const [rawMap, setRawMap] = useState({}); // map id_cita (string) -> raw cita
  const [popup, setPopup] = useState({ show: false, type: "success", title: "", message: "" });
  const [citaSeleccionada, setCitaSeleccionada] = useState(null);
  const [horariosDisponibles, setHorariosDisponibles] = useState([]);
  const [nuevoHorario, setNuevoHorario] = useState("");
  const [loading, setLoading] = useState(false);

  // Asegura formato HH:MM:SS para enviar al backend
  const asegurarSegundos = (hora) => {
    if (!hora) return "";
    const parts = String(hora).split(":");
    if (parts.length === 2) return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}:00`;
    if (parts.length === 3) return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}:${parts[2].padStart(2, "0")}`;
    return hora;
  };

  // Mostrar HH:MM (para el título y select)
  const mostrarHHMM = (hora) => {
    if (!hora) return "";
    const parts = String(hora).split(":");
    if (parts.length >= 2) return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
    return hora;
  };

  useEffect(() => {
    let mounted = true;

    const cargarCitas = async (idPaciente) => {
      setLoading(true);
      try {
        const data = await obtenerCitasPorPaciente(idPaciente);
        const map = {};
        const eventos = (data || [])
          .filter((c) => (c.estado || "").toLowerCase() === "confirmada")
          .map((c) => {
            const key = String(c.id_cita);
            map[key] = c;
            if (!c.fecha_cita) return null;
            const hora = c.hora_cita ? (c.hora_cita.split(":").length === 2 ? `${c.hora_cita}:00` : c.hora_cita) : null;
            const fechaIso = hora ? `${c.fecha_cita}T${hora}` : c.fecha_cita;
            return {
              id: key,
              title: `${c.hora_cita ? mostrarHHMM(c.hora_cita) + " - " : ""}${c.servicio || ""} - Dr. ${c.doctor || ""}`,
              start: fechaIso,
              allDay: false,
              extendedProps: { raw: c },
            };
          })
          .filter(Boolean);

        if (!mounted) return;
        setCitas(eventos);
        setRawMap(map);
      } catch (err) {
        console.error("Error cargando citas:", err);
        if (mounted) setPopup({ show: true, type: "error", title: "Error", message: "No se pudieron cargar las citas." });
      } finally {
        if (mounted) setLoading(false);
      }
    };

    const resolverPacienteYCargar = async () => {
      try {
        setLoading(true);
        const usuario = getUsuarioActual();

        if (usuario && usuario.id_paciente) {
          await cargarCitas(usuario.id_paciente);
          return;
        }

        if (!usuario) {
          setPopup({
            show: true,
            type: "error",
            title: "Usuario no encontrado",
            message: "No se detectó usuario. Inicia sesión para ver tus citas.",
          });
          return;
        }

        const pacientes = await obtenerPacientes();
        let encontrado = null;

        if (usuario.correo) {
          encontrado = (pacientes || []).find((p) => p.correo && p.correo.toLowerCase() === String(usuario.correo).toLowerCase());
        }

        if (!encontrado && usuario.nombre) {
          encontrado = (pacientes || []).find((p) => p.nombre && String(p.nombre).toLowerCase().includes(String(usuario.nombre).toLowerCase()));
        }

        if (encontrado) {
          await cargarCitas(encontrado.id_paciente);
          return;
        }

        setPopup({
          show: true,
          type: "error",
          title: "Paciente no encontrado",
          message: "No hay un registro de paciente asociado a tu usuario. Contacta al administrador.",
        });
      } catch (err) {
        console.error("Error resolviendo paciente:", err);
        setPopup({ show: true, type: "error", title: "Error", message: "Ocurrió un error al intentar cargar tus citas." });
      } finally {
        setLoading(false);
      }
    };

    resolverPacienteYCargar();

    return () => {
      mounted = false;
    };
  }, []);

  const handleEventClick = async (info) => {
    try {
      const evento = info.event;
      if (!evento) return;

      const idCita = String(evento.id);
      const rawFromEvent = evento.extendedProps?.raw || null;
      const storedRaw = rawFromEvent || rawMap[idCita] || null;
      const idDoctor = storedRaw?.id_doctor ?? evento.extendedProps?.id_doctor;

      // obtener fecha YYYY-MM-DD
      let fechaCita = null;
      if (evento.startStr) fechaCita = String(evento.startStr).split("T")[0];
      else if (evento.start) {
        const d = evento.start;
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        const dd = String(d.getDate()).padStart(2, "0");
        fechaCita = `${yyyy}-${mm}-${dd}`;
      }

      setCitaSeleccionada({
        id: idCita,
        title: evento.title,
        date: fechaCita ? `${fechaCita}T${evento.startStr?.split("T")[1] ?? ""}` : evento.startStr,
        raw: storedRaw,
      });

      setNuevoHorario("");
      setHorariosDisponibles([]);

      if (!idDoctor) {
        setPopup({ show: true, type: "error", title: "Falta información", message: "La cita no contiene id del doctor. Revisa backend." });
        return;
      }

      const disponibilidad = await obtenerDisponibilidadDoctor(Number(idDoctor));
      if (!disponibilidad || !Array.isArray(disponibilidad.fechas)) {
        setPopup({ show: true, type: "error", title: "Sin disponibilidad", message: "No se obtuvo disponibilidad del doctor." });
        return;
      }

      const dia = disponibilidad.fechas.find((f) => f.fecha === fechaCita);
      const horariosRaw = dia?.horarios || []; // strings "HH:MM" o "HH:MM:SS"
      const horarios = horariosRaw.map((h) => mostrarHHMM(h));
      setHorariosDisponibles(horarios);

      if (!horarios.length) {
        setPopup({ show: true, type: "info", title: "Sin horarios", message: "No hay horarios libres para esa fecha." });
      }
    } catch (err) {
      console.error("Error en handleEventClick:", err);
      setPopup({ show: true, type: "error", title: "Error", message: "Error al cargar horarios disponibles." });
    }
  };

  const handleReagendar = async () => {
    if (!citaSeleccionada) {
      setPopup({ show: true, type: "error", title: "Sin selección", message: "No hay cita seleccionada." });
      return;
    }
    if (!nuevoHorario) {
      setPopup({ show: true, type: "error", title: "Sin horario", message: "Selecciona un nuevo horario." });
      return;
    }

    try {
      const fechaCita = String(citaSeleccionada.date).split("T")[0];
      const horaFinalSegundos = asegurarSegundos(nuevoHorario);

      const payload = {
        fecha_cita: fechaCita,
        hora_cita: horaFinalSegundos,
        observacion: `Reagendada a ${horaFinalSegundos}`,
      };

      const res = await actualizarCita(citaSeleccionada.id, payload);
      if (!res) {
        setPopup({ show: true, type: "error", title: "Error", message: "Respuesta inesperada del servidor." });
        return;
      }

      if (res.error) {
        const alternativas = Array.isArray(res.alternativas) ? res.alternativas.join(", ") : (res.alternativas || "No hay alternativas");
        setPopup({ show: true, type: "error", title: "No se pudo reagendar", message: `${res.error}. Alternativas: ${alternativas}` });
        return;
      }

      const citaActualizada = res.cita || res;

      setCitas((prev) =>
        prev.map((ev) => {
          if (String(ev.id) !== String(citaSeleccionada.id)) return ev;

          const nuevaHora = citaActualizada.hora_cita ? mostrarHHMM(citaActualizada.hora_cita) : mostrarHHMM(horaFinalSegundos);
          const nuevoStart = (citaActualizada.fecha_cita && (citaActualizada.hora_cita || horaFinalSegundos))
            ? `${citaActualizada.fecha_cita}T${asegurarSegundos(citaActualizada.hora_cita || horaFinalSegundos)}`
            : `${fechaCita}T${asegurarSegundos(horaFinalSegundos)}`;
          const nuevoTitle = `${nuevaHora} - ${citaActualizada.servicio || ev.extendedProps?.raw?.servicio || ""} - Dr. ${citaActualizada.doctor || ev.extendedProps?.raw?.doctor || ""}`;

          return {
            ...ev,
            start: nuevoStart,
            title: nuevoTitle,
            extendedProps: { ...ev.extendedProps, raw: citaActualizada },
          };
        })
      );

      setPopup({ show: true, type: "success", title: "Reprogramada", message: "Cita reprogramada correctamente." });
      setCitaSeleccionada(null);
      setHorariosDisponibles([]);
      setNuevoHorario("");

      if (citaActualizada && (citaActualizada.id_cita || citaActualizada.id)) {
        const key = String(citaActualizada.id_cita || citaActualizada.id);
        setRawMap((m) => ({ ...m, [key]: citaActualizada }));
      }
    } catch (err) {
      console.error("Error al reagendar cita:", err);
      const serverMsg = err?.response?.data || err?.message;
      setPopup({ show: true, type: "error", title: "Error", message: serverMsg || "Ocurrió un error al reagendar." });
    }
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Mis Citas Confirmadas</h1>

      {loading && <p>Cargando citas...</p>}

      <FullCalendar
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        locales={[esLocale]}
        locale="es"
        events={citas}
        height="auto"
        eventClick={handleEventClick}
      />

      {citaSeleccionada && (
        <div className="mt-4 p-4 border rounded bg-gray-50">
          <h2 className="text-lg font-semibold mb-2">Reagendar cita</h2>
          <p className="mb-2">
            <strong>Cita:</strong> {citaSeleccionada.title}
            <br />
            <strong>Fecha:</strong> {String(citaSeleccionada.date).split("T")[0]}
          </p>

          <label className="block mb-2">
            Selecciona nuevo horario:
            <select
              value={nuevoHorario}
              onChange={(e) => setNuevoHorario(e.target.value)}
              className="ml-2 border rounded px-2 py-1"
            >
              <option value="">--Selecciona--</option>
              {horariosDisponibles.length === 0 && <option value="">(No hay horarios disponibles)</option>}
              {horariosDisponibles.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-2">
            <button onClick={handleReagendar} className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
              Confirmar
            </button>
            <button
              onClick={() => {
                setCitaSeleccionada(null);
                setHorariosDisponibles([]);
                setNuevoHorario("");
              }}
              className="ml-2 bg-gray-300 px-4 py-2 rounded hover:bg-gray-400"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {popup.show && (
        <StatusPopup
          type={popup.type}
          title={popup.title}
          message={popup.message}
          onClose={() => setPopup({ ...popup, show: false })}
        />
      )}
    </div>
  );
}
