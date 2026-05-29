import axios from "axios";

const API_URL = "http://localhost:5000/api/servicios";

// 🔹 Obtener todos los servicios
export const fetchServicios = async () => {
  const res = await axios.get(API_URL);
  return res.data;
};
