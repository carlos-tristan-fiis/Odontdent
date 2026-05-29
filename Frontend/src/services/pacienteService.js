import axios from "axios";


const API_URL = "http://localhost:5000/api/pacientes";

// -----------------------------
// 🔹 OBTENER TODOS LOS PACIENTES
// -----------------------------
export const obtenerPacientes = async () => {
  try {
    const response = await axios.get(API_URL);
    return response.data;
  } catch (error) {
    console.error("❌ Error al obtener pacientes:", error.response?.data || error.message);
    throw error;
  }
};

// -----------------------------
// 🔹 OBTENER PACIENTE POR ID
// -----------------------------
export const getPacienteById = async (idPaciente) => {
  try {
    const response = await axios.get(`${API_URL}/${idPaciente}`);
    return response.data;
  } catch (error) {
    console.error("❌ Error al obtener paciente:", error.response?.data || error.message);
    throw error;
  }
};

// -----------------------------
// 🔹 ACTUALIZAR PACIENTE (ADMIN)
// -----------------------------
export const updatePaciente = async (idPaciente, datos) => {
  try {
    const response = await axios.put(`${API_URL}/${idPaciente}`, datos);
    return response.data;
  } catch (error) {
    console.error("❌ Error al actualizar paciente:", error.response?.data || error.message);
    throw error;
  }
};

// -----------------------------
// 🔹 ACTUALIZAR PERFIL DEL PACIENTE (PARTE DEL USUARIO)
// -----------------------------
export const updatePerfilPaciente = async (idPaciente, datos) => {
  try {
    const camposPermitidos = {
      telefono: datos.telefono,
      correo: datos.correo,
      direccion: datos.direccion,
    };

    const response = await axios.put(`${API_URL}/${idPaciente}/perfil`, camposPermitidos);
    return response.data;
  } catch (error) {
    console.error("❌ Error al actualizar perfil del paciente:", error.response?.data || error.message);
    throw error;
  }
};

// -----------------------------
// 🔹 REGISTRAR NUEVO PACIENTE
// -----------------------------
export const createPaciente = async (datos) => {
  try {
    const response = await axios.post(API_URL, datos);
    return response.data;
  } catch (error) {
    console.error("❌ Error al registrar paciente:", error.response?.data || error.message);
    throw error;
  }
};

// -----------------------------
// 🔹 ELIMINAR PACIENTE
// -----------------------------
export const deletePaciente = async (idPaciente) => {
  try {
    const response = await axios.delete(`${API_URL}/${idPaciente}`);
    return response.data;
  } catch (error) {
    console.error("❌ Error al eliminar paciente:", error.response?.data || error.message);
    throw error;
  }
};

// -----------------------------
// 🔹 OBTENER PACIENTE POR CORREO
// -----------------------------
export const obtenerPacientePorCorreo = async (correo) => {
  try {
    const correoCodificado = encodeURIComponent(correo);
    const response = await axios.get(`${API_URL}/correo/${correoCodificado}`);
    return response.data;
  } catch (error) {
    console.error("❌ Error al obtener paciente por correo:", error.response?.data || error.message);
    throw error;
  }
};
