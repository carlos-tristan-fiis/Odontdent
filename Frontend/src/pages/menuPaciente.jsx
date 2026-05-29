import { useState } from "react";
import { FaHome, FaUsersCog, FaCalendarAlt } from "react-icons/fa";
import { getUsuarioActual } from "../services/authService";
import PlantillaMenu from "../components/plantillamenu";
import MiPerfil from "../modules/miperfil";
import CrearCita from "../modules/crearCita";
import MiCitaCalendar from "../modules/miCita";

export default function MenuPaciente() {
  const usuario = getUsuarioActual();
  const username = usuario?.nombre || "Paciente";

  const [activePage, setActivePage] = useState("miperfil");

  const sidebarItems = [
    { icon: FaHome, label: "Mi perfil", page: "miperfil" },
    { icon: FaUsersCog, label: "Crear cita", page: "cita" },
    { icon: FaCalendarAlt, label: "Mis citas", page: "miscitas" },
  ];

  const headerInfo = {
    miperfil: {
      title: "MI PERFIL",
      description: `Bienvenido, ${username}. Aquí puedes actualizar tu información personal.`,
    },
    cita: {
      title: "CREAR CITA",
      description: "Programa una cita previa.",
    },
    miscitas: {
      title: "MIS CITAS",
      description: "Consulta tus citas médicas programadas.",
    },
  };

    const renderPage = (page) => {
    switch (page) {
      case "miperfil":
        return <MiPerfil />;
      case "cita":
        return <CrearCita />; // 👈 aquí muestra el formulario real
      case "miscitas":
        return <MiCitaCalendar />;
      default:
        return <div>Página no encontrada</div>;
    }
  };

  return (
    <PlantillaMenu
      username={username}
      sidebarItems={sidebarItems}
      headerInfo={headerInfo}
      headerBgColor="#4E85EB"
      headerUserBgColor="#0D47A1"
      headerTextColor="white"
      sidebarBgColor="#81ADFF"
      sidebarTextColor="white"
      sidebarHoverColor="#42A5F5"
      sidebarLogoutBgColor="#4E85EB"
      sidebarLogoutHoverColor="#F88787"
      sidebarLogoutTextColor="#5B5353"
      activePage={activePage}         
      setActivePage={setActivePage}
    >
      {() => renderPage(activePage)}
    </PlantillaMenu>
  );
}
