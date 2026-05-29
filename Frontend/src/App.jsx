import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import Inicio from "./pages/inicio";
import Login from "./pages/login";
import Register from "./pages/register";

import MenuAdmin from "./pages/menuAdmin";
import MenuRecepcionista from "./pages/menuRecepcionista";
import MenuPaciente from "./pages/menuPaciente";
import MenuDoctor from "./pages/menuDoctor"; 
import { getUsuarioActual } from "./services/authService";
import RegistrarPacienteMini from "./pages/RegistrarPacienteMini"; // 👈 IMPORTANTE
import RegistrarPaciente from "./pages/RegistrarPaciente"; // crea este archivo
import RegistrarCita from "./modules/RegistrarCita"; // si usas ruta directa para registrar cita
import VerificarCodigo from "./pages/VerificarCodigo";
import RestablecerPassword from "./pages/RestablecerPassword";
import RecuperarPassword from "./pages/RecuperarPassword";

// Componente de protección de rutas
function RutaPrivada({ children, roles }) {
  const usuario = getUsuarioActual();

  if (!usuario) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(usuario.id_rol)) {
    return <Navigate to="/inicio" replace />;
  }

  return children;
}

function App() {
  return (
    <Router>
      <Routes>

        {/* Página inicial */}
        <Route path="/" element={<Navigate to="/inicio" />} />

        {/* Públicas */}
        <Route path="/inicio" element={<Inicio />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Recuperar contraseña */}
        <Route path="/recuperar-password" element={<RecuperarPassword />} />
        <Route path="/verificar-codigo" element={<VerificarCodigo />} />
        <Route path="/restablecer-password" element={<RestablecerPassword />} />

        {/* Panel Admin */}
        <Route
          path="/menuAdmin"
          element={
            <RutaPrivada roles={[1]}>
              <MenuAdmin />
            </RutaPrivada>
          }
        />

        {/* Panel Paciente */}
        <Route
          path="/menuPaciente"
          element={
            <RutaPrivada roles={[2]}>
              <MenuPaciente />
            </RutaPrivada>
          }
        />

        {/* Panel Recepcionista */}
        <Route
          path="/menuRecepcionista"
          element={
            <RutaPrivada roles={[3]}>
              <MenuRecepcionista />
            </RutaPrivada>
          }
        />
        <Route
          path="/menuDoctor"
          element={
            <RutaPrivada roles={[4]}>
              <MenuDoctor />
            </RutaPrivada>
          }
        />

        <Route
          path="/recepcionista/registrar-paciente"
          element={
            <RutaPrivada roles={[3]}>
              <RegistrarPacienteMini />
            </RutaPrivada>
          }
        />

        {/* Rutas recepción */}
        <Route
          path="/recepcionista/registrar-cita"
          element={
            <RutaPrivada roles={[3]}>
              <RegistrarCita />
            </RutaPrivada>
          }
        />
        <Route
          path="/recepcionista/registrar-paciente"
          element={
            <RutaPrivada roles={[3]}>
              <RegistrarPaciente />
            </RutaPrivada>
          }
        />


        {/* 404 */}
        <Route
          path="*"
          element={<h1 className="text-center mt-20 text-2xl">404 - Page Not Found</h1>}
        />

      </Routes>
    </Router>
  );
}

export default App;
