// src/services/api.js
import axios from "axios";

// =============================
// Instancia base de Axios
// =============================
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// =============================
// Interceptor de petición
// =============================
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// =============================
// Interceptor de respuesta
// =============================
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const originalRequest = error.config;

      // ⚠️ Solo redirige al login si el 401 NO viene de /usuarios/login
      if (
        error.response.status === 401 &&
        !originalRequest.url.includes("/usuarios/login")
      ) {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        window.location.href = "/login";
      }
    }

    // Permite que los componentes manejen el error
    return Promise.reject(error);
  }
);

export default api;

