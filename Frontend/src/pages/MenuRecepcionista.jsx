import { useState } from "react";
import { 
  FaCalendarCheck,
  FaCalendarPlus,
  FaUserInjured 
} from "react-icons/fa";

import PlantillaMenu from "../components/plantillamenu";
import { getUsuarioActual } from "../services/authService";

import GestionarCitas from "../modules/gestionarCitas";
import ListaPacientes from "../modules/listaPacientes";
import RegistrarCita from "../modules/RegistrarCita"; // 🔥 NUEVO IMPORT

export default function MenuRecepcionista() {
  const usuario = getUsuarioActual();
  const username = usuario?.nombre || "Recepcionista";

  const [activePage, setActivePage] = useState("citas");

  // 🔥 NUEVA OPCIÓN AGREGADA AL SIDEBAR
  const sidebarItems = [
    { icon: FaCalendarCheck, label: "Gestionar citas", page: "citas" },
    { icon: FaCalendarPlus, label: "Registrar cita", page: "registrarCita" },
    { icon: FaUserInjured, label: "Pacientes", page: "pacientes" },
  ];

  // 🔥 NUEVA CONFIGURACIÓN DEL HEADER
  const headerInfo = {
    citas: {
      title: "GESTIONAR CITAS",
      description:
        "Visualiza, confirma o rechaza las citas registradas por los pacientes.",
    },
    registrarCita: {
      title: "REGISTRAR CITA",
      description:
        "Registra una cita confirmada directamente desde recepción.",
    },
    pacientes: {
      title: "PACIENTES",
      description:
        "Consulta la información de los pacientes registrados en el sistema.",
    },
  };

  // 🔥 SWITCH ACTUALIZADO CON LA NUEVA PÁGINA
  const renderPage = (page) => {
    switch (page) {
      case "citas":
        return <GestionarCitas />;
      case "registrarCita":
        return <RegistrarCita />;
      case "pacientes":
        return <ListaPacientes />;
      default:
        return <div>Página no encontrada</div>;
    }
  };

  return (
    <PlantillaMenu
      username={username}
      sidebarItems={sidebarItems}
      headerInfo={headerInfo}
      headerBgColor="#7E57C2"
      headerUserBgColor="#5E35B1"
      headerTextColor="white"
      sidebarBgColor="#B39DDB"
      sidebarTextColor="#FFFFFF"
      sidebarHoverColor="#9575CD"
      sidebarLogoutBgColor="#7E57C2"
      sidebarLogoutHoverColor="#AB47BC"
      sidebarLogoutTextColor="#F3E5F5"
      activePage={activePage}
      setActivePage={setActivePage}
    >
      {() => renderPage(activePage)}
    </PlantillaMenu>
  );
}
