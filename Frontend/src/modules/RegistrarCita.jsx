import { useEffect, useState } from "react";
import { fetchDoctores } from "../services/doctorService";
import { fetchServicios } from "../services/servicioService";
import { registrarCitaConfirmada } from "../services/citaService";
import { obtenerDisponibilidadDoctor } from "../services/citaService";
import { obtenerPacientePorCorreo } from "../services/pacienteService";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";

export default function RegistrarCitaConfirmada() {
  const [servicios, setServicios] = useState([]);
  const [doctores, setDoctores] = useState([]);

  const [correo, setCorreo] = useState("");
  const [paciente, setPaciente] = useState(null);
  const [noEncontrado, setNoEncontrado] = useState(false);

  // NUEVOS: fechas y horas dinámicas
  const [fechasDisponibles, setFechasDisponibles] = useState([]);
  const [horariosDisponibles, setHorariosDisponibles] = useState([]);

  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    id_servicio: "",
    id_doctor: "",
    fecha_cita: "",
    hora_cita: "",
    observaciones: ""
  });

  // ===========================
  // 🔹 CARGAR SERVICIOS Y DOCTORES
  // ===========================
  useEffect(() => {
    const load = async () => {
      try {
        const [serviciosData, doctoresData] = await Promise.all([
          fetchServicios(),
          fetchDoctores(),
        ]);
        setServicios(serviciosData);
        setDoctores(doctoresData);
      } catch (error) {
        toast.error("Error al cargar servicios o doctores.");
      }
    };
    load();
  }, []);

  // ===========================
  // 🔹 BUSCAR PACIENTE
  // ===========================
  const buscarPaciente = async () => {
    if (!correo || !correo.includes("@")) {
      toast.warn("Ingrese un correo válido.");
      return;
    }

    try {
      const data = await obtenerPacientePorCorreo(correo);

      if (data.existe) {
        setPaciente({
          id_paciente: data.id_paciente,
          nombres: data.nombre,
          apellidos: data.apellido_paterno + " " + data.apellido_materno,
          correo: data.correo,
          telefono: data.telefono,
        });
        setNoEncontrado(false);
        toast.success("Paciente encontrado.");
      } else {
        setPaciente(null);
        setNoEncontrado(true);
        toast.error("Paciente no encontrado.");
      }
    } catch (error) {
      setPaciente(null);
      setNoEncontrado(true);
      toast.error("Paciente no encontrado.");
    }
  };

  // ===========================
  // 🔹 CARGAR DISPONIBILIDAD DEL DOCTOR
  // ===========================
  useEffect(() => {
    if (!formData.id_doctor) return;

    const cargarDisponibilidad = async () => {
      try {
        const res = await obtenerDisponibilidadDoctor(formData.id_doctor);

        setFechasDisponibles(res.fechas || []);
        setHorariosDisponibles([]);

        setFormData(prev => ({
          ...prev,
          fecha_cita: "",
          hora_cita: ""
        }));
      } catch (error) {
        toast.error("No se pudo cargar disponibilidad del doctor.");
      }
    };

    cargarDisponibilidad();
  }, [formData.id_doctor]);

  // ===========================
  // 🔹 CARGAR HORARIOS SEGÚN FECHA
  // ===========================
  useEffect(() => {
    if (!formData.fecha_cita) return;

    const fechaSel = fechasDisponibles.find(
      (f) => f.fecha === formData.fecha_cita
    );

    setHorariosDisponibles(fechaSel ? fechaSel.horarios : []);

    setFormData(prev => ({
      ...prev,
      hora_cita: ""
    }));
  }, [formData.fecha_cita, fechasDisponibles]);

  // ===========================
  // 🔹 REGISTRAR CITA CONFIRMADA
  // ===========================
const usuario = JSON.parse(localStorage.getItem("usuario"));

const handleSubmit = async () => {

  if (!paciente) return toast.warn("Debe seleccionar un paciente.");

  if (!formData.id_servicio || !formData.id_doctor || !formData.fecha_cita || !formData.hora_cita)
    return toast.warn("Complete todos los campos obligatorios.");

  const data = {
    id_paciente: paciente.id_paciente,
    id_servicio: formData.id_servicio,
    id_doctor: formData.id_doctor,
    fecha_cita: formData.fecha_cita,
    hora_cita: `${formData.hora_cita}:00`,
    observaciones: formData.observaciones,
    estado: "CONFIRMADA",
    usuario_registro: usuario?.id_usuario  // 🔥 NECESARIO
  };

    try {
      setLoading(true);
      await registrarCitaConfirmada(data);
      toast.success("✔ Cita registrada correctamente.");

      // Limpiar formulario
      setCorreo("");
      setPaciente(null);
      setNoEncontrado(false);
      setFormData({
        id_servicio: "",
        id_doctor: "",
        fecha_cita: "",
        hora_cita: "",
        observaciones: ""
      });
      setFechasDisponibles([]);
      setHorariosDisponibles([]);

    } catch (error) {
      toast.error("Error al registrar la cita.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 w-full">
      <div className="bg-white rounded-2xl shadow-xl p-8 border-t-4 border-purple-500">
        <h2 className="text-3xl font-bold text-purple-800 mb-6">
          Registrar Cita
        </h2>

        {/* =================== BUSCAR PACIENTE =================== */}
        <div className="mb-8">
          <label className="font-semibold text-gray-800 text-sm">
            Correo del Paciente
          </label>

          <div className="flex gap-3 mt-2">
            <input
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="border p-3 rounded-lg w-72 bg-gray-50"
              placeholder="correo@ejemplo.com"
            />
            <button
              onClick={buscarPaciente}
              className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-lg"
            >
              Buscar
            </button>
          </div>

          {paciente && (
            <div className="mt-3 text-green-700 font-medium">
              ✔ {paciente.nombres} {paciente.apellidos}
            </div>
          )}

          {noEncontrado && (
            <div className="mt-4 bg-red-100 border border-red-400 text-red-700 p-3 rounded-lg">
              Paciente no encontrado.
              <div className="mt-3">
                <Link
                  to={`/recepcionista/registrar-paciente?correo=${correo}`}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg"
                >
                  Registrar Paciente
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* =================== FORMULARIO =================== */}
        <div className="grid md:grid-cols-2 gap-6">

          {/* Servicio */}
          <div>
            <label className="font-semibold text-gray-800 text-sm">
              Servicio
            </label>
            <select
              value={formData.id_servicio}
              onChange={(e) =>
                setFormData({ ...formData, id_servicio: e.target.value })
              }
              className="mt-2 w-full border p-3 rounded-lg bg-gray-50 cursor-pointer"
            >
              <option value="">Seleccione</option>
              {servicios.map((s) => (
                <option key={s.id_servicio} value={s.id_servicio}>
                  {s.nombre_servicio}
                </option>
              ))}
            </select>
          </div>

          {/* Doctor */}
          <div>
            <label className="font-semibold text-gray-800 text-sm">
              Doctor
            </label>
            <select
              value={formData.id_doctor}
              onChange={(e) =>
                setFormData({ ...formData, id_doctor: e.target.value })
              }
              className="mt-2 w-full border p-3 rounded-lg bg-gray-50 cursor-pointer"
            >
              <option value="">Seleccione</option>
              {doctores.map((d) => (
                <option key={d.id_doctor} value={d.id_doctor}>
                  {d.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Fecha dinámica */}
          <div>
            <label className="font-semibold text-gray-800 text-sm">
              Fecha disponible
            </label>
            <select
              value={formData.fecha_cita}
              onChange={(e) =>
                setFormData({ ...formData, fecha_cita: e.target.value })
              }
              disabled={!fechasDisponibles.length}
              className="mt-2 w-full border p-3 rounded-lg bg-gray-50 cursor-pointer disabled:opacity-50"
            >
              <option value="">Seleccione</option>
              {fechasDisponibles.map((f) => (
                <option key={f.fecha} value={f.fecha}>
                  {f.fecha}
                </option>
              ))}
            </select>
          </div>

          {/* Hora dinámica */}
          <div>
            <label className="font-semibold text-gray-800 text-sm">
              Horario disponible
            </label>
            <select
              value={formData.hora_cita}
              onChange={(e) =>
                setFormData({ ...formData, hora_cita: e.target.value })
              }
              disabled={!horariosDisponibles.length}
              className="mt-2 w-full border p-3 rounded-lg bg-gray-50 cursor-pointer disabled:opacity-50"
            >
              <option value="">Seleccione</option>
              {horariosDisponibles.map((h, i) => (
                <option key={i} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Observaciones */}
        <div className="mt-6">
          <label className="font-semibold text-gray-800 text-sm">
            Observaciones
          </label>
          <textarea
            rows={3}
            value={formData.observaciones}
            onChange={(e) =>
              setFormData({ ...formData, observaciones: e.target.value })
            }
            className="mt-2 w-full border p-3 rounded-lg bg-gray-50"
            placeholder="Motivo de consulta..."
          />
        </div>

        {/* Botón */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className={`mt-8 w-full py-3 rounded-lg font-bold text-white text-lg transition-all ${
            loading
              ? "bg-gray-400"
              : "bg-purple-600 hover:bg-purple-700 hover:-translate-y-0.5 shadow-lg"
          }`}
        >
          {loading ? "Registrando..." : "Registrar Cita"}
        </button>
      </div>
    </div>
  );
}
