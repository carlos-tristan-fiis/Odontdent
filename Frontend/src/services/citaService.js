import axios from "axios";

const API_URL = "http://localhost:5000/api/citas";

const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

// ========================================
// 🔹 Obtener todas las citas
// ========================================
export const obtenerCitas = async () => {
  const res = await api.get(`/`);
  return res.data;
};

// ========================================
// 🔹 Crear cita reservada por paciente (normal)
// ========================================
export const crearCita = async (data) => {
  const res = await api.post(`/`, data);
  return res.data;
};

// ========================================
// 🔹 Registrar cita confirmada por recepcionista (NUEVO)
// ========================================
export const registrarCitaConfirmada = async (data) => {
  const res = await api.post(`/registrar-confirmada`, data);
  return res.data;
};

// ========================================
// 🔹 Consultar citas por paciente
// ========================================
export const obtenerCitasPorPaciente = async (id_paciente) => {
  const res = await api.get(`/paciente/${id_paciente}`);
  return res.data;
};

// ========================================
// 🔹 Consultar citas por doctor
// ========================================
export const obtenerCitasPorDoctor = async (id_doctor) => {
  const res = await api.get(`/doctor/${id_doctor}`);
  return res.data;
};

// ========================================
// 🔹 Actualizar cita (general) -> PUT /:id
// ========================================
export const actualizarCita = async (id_cita, data) => {
  const res = await api.put(`/${id_cita}`, data);
  return res.data;
};

// ========================================
// 🔹 Confirmar / Rechazar / Editar (rutas usadas por frontend)
// ========================================
export const confirmarCita = async (id_cita) => {
  const res = await api.put(`/${id_cita}/confirmar`);
  return res.data;
};

export const rechazarCita = async (id_cita, observacion) => {
  const res = await api.put(`/${id_cita}/rechazar`, { observacion });
  return res.data;
};

export const editarCita = async (id_cita, data) => {
  const res = await api.put(`/${id_cita}/editar`, data);
  return res.data;
};

// ========================================
// 🔹 Obtener disponibilidad del doctor
// ========================================
export const obtenerDisponibilidadDoctor = async (id_doctor) => {
  try {
    const res = await api.get(`/disponibilidad/${id_doctor}`);
    return res.data;
  } catch (error) {
    console.error("❌ Error al obtener disponibilidad:", error);
    throw error;
  }
};