import { useState } from "react";
import { FaCalendarAlt } from "react-icons/fa";
import { getUsuarioActual } from "../services/authService";
import PlantillaMenu from "../components/plantillamenu";
import Agenda from "../modules/agenda"; // módulo de agenda (crea este archivo después)

export default function MenuDoctor() {
  // obtener usuario actual
  const usuario = getUsuarioActual();
  const username = usuario?.nombre || "Doctor";

  // página activa por defecto
  const [activePage, setActivePage] = useState("agenda");

  // items del sidebar (solo Agenda por ahora)
  const sidebarItems = [
    { icon: FaCalendarAlt, label: "Agenda", page: "agenda" },
  ];

  // información del header por página
  const headerInfo = {
    agenda: {
      title: "AGENDA",
      description: `Bienvenido, ${username}. Aquí puedes ver y gestionar tu agenda.`,
    },
  };

  // renderizar el contenido según la página activa
  const renderPage = (page) => {
    switch (page) {
      case "agenda":
        return <Agenda />;
      default:
        return <div>Página no encontrada</div>;
    }
  };

  return (
    <PlantillaMenu
      username={username}
      sidebarItems={sidebarItems}
      headerInfo={headerInfo}
      headerBgColor="#399F42"
      headerUserBgColor="#106517"
      headerTextColor="white"
      sidebarBgColor="#81B960"
      sidebarTextColor="white"
      sidebarHoverColor="#A3DD81"
      sidebarLogoutBgColor="#399F42"
      sidebarLogoutHoverColor="#106517"
      sidebarLogoutTextColor="#5B5353"
      activePage={activePage}
      setActivePage={setActivePage}
    >
      {() => renderPage(activePage)}
    </PlantillaMenu>
  );
}
