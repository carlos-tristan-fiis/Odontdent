import api from "./api";

// ======================================
// Registro de usuario
// ======================================
export const registerUsuario = async (data) => {
  try {
    const response = await api.post("/usuarios/register", data);
    return response.data;
  } catch (error) {
    console.error("Error al registrar usuario:", error);
    throw error.response?.data || { error: "Error desconocido al registrar usuario" };
  }
};

// ======================================
// Login de usuario
// ======================================
export const loginUsuario = async (data) => {
  try {
    const response = await api.post("/usuarios/login", data);

    if (response.status === 201) {
      const usuario = {
        id_usuario: response.data.id_usuario,
        nombre: response.data.nombre,
        apellido_paterno: response.data.apellido_paterno,
        apellido_materno: response.data.apellido_materno,
        dni: response.data.dni,
        fecha_nacimiento: response.data.fecha_nacimiento,
        telefono: response.data.telefono,
        correo: response.data.correo,
        id_rol: response.data.id_rol || 1,
        rol: response.data.rol || "",
      };

      localStorage.setItem("usuario", JSON.stringify(usuario));
      return { msg: response.data.msg, ...usuario };
    } else {
      throw new Error(response.data?.msg || "Error al iniciar sesión");
    }
  } catch (error) {
    const e = new Error(error.response?.data?.msg || "Error desconocido");
    e.status = error.response?.status;
    throw e;
  }
};

// ======================================
// Logout
// ======================================
export const logoutUsuario = () => {
  localStorage.removeItem("usuario");
  window.location.href = "/login";
};

// ======================================
// Obtener usuario logueado
// ======================================
export const getUsuarioActual = () => {
  const usuario = localStorage.getItem("usuario");
  return usuario ? JSON.parse(usuario) : null;
};

// ======================================
// Obtener perfil del paciente
// ======================================
export const getPerfilPaciente = async () => {
  try {
    const usuario = getUsuarioActual();
    if (!usuario?.id_usuario) throw new Error("Usuario no autenticado");

    const response = await api.get(`/pacientes/${usuario.id_usuario}`);
    return response.data;
  } catch (error) {
    console.error("Error al obtener perfil del paciente:", error);
    throw error.response?.data || { error: "Error al cargar el perfil" };
  }
};

// ======================================
// RECUPERAR PASSWORD
// ======================================
export async function enviarCodigoRecuperacion(correo) {
  const res = await fetch("http://localhost:5000/api/auth/recuperar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo })
  });

  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function verificarCodigo(correo, codigo) {
  const res = await fetch("http://localhost:5000/api/auth/verificar-codigo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo, codigo })
  });

  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function restablecerPassword(correo, password) {
  const res = await fetch("http://localhost:5000/api/auth/restablecer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo, password })
  });

  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}
