import { useState, useEffect } from "react";
import { FaHome, FaUsersCog, FaUserShield, FaCogs, FaStethoscope } from "react-icons/fa";
import { getUsuarioActual } from "../services/authService";
import PlantillaMenu from "../components/plantillamenu";

import Personal from "../modules/personal";
import Roles from "../modules/roles";
import Opciones from "../modules/opciones";
import Servicios from "../modules/servicios"; // 🔹 Importar servicios
import PanelAdmin from "../modules/paneladmin";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function MenuAdmin() {
  const usuario = getUsuarioActual();
  const username = usuario?.nombre || "Administrador";

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [opciones, setOpciones] = useState([]);
  const [servicios, setServicios] = useState([]); // 🔹 Estado para servicios

  useEffect(() => {
    fetchUsuarios();
    fetchRoles();
    fetchOpciones();
    fetchServicios(); // 🔹 Cargar servicios
  }, []);

  const fetchUsuarios = async () => {
    try {
      const res = await fetch(`${API_URL}/usuarios`);
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error cargando usuarios:", err);
    }
  };

  const fetchRoles = async () => {
    try {
      const res = await fetch(`${API_URL}/roles`);
      const data = await res.json();
      setRoles(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error cargando roles:", err);
    }
  };

  const fetchOpciones = async () => {
    try {
      const res = await fetch(`${API_URL}/opciones`);
      const data = await res.json();
      setOpciones(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error cargando opciones:", err);
    }
  };

  const fetchServicios = async () => { // 🔹 Fetch servicios
    try {
      const res = await fetch(`${API_URL}/servicios`);
      const data = await res.json();
      setServicios(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error cargando servicios:", err);
    }
  };

  const sidebarItems = [
    { icon: FaHome, label: "Inicio", page: "inicio" },
    { icon: FaUsersCog, label: "Personal", page: "personal" },
    { icon: FaUserShield, label: "Roles", page: "roles" },
    { icon: FaCogs, label: "Opciones", page: "opciones" },
    { icon: FaStethoscope, label: "Servicios", page: "servicios" }, // 🔹 Agregar servicios al menú
  ];

  const headerInfo = {
    inicio: {
      title: "PANEL ADMINISTRADOR",
      description: `Bienvenido, ${username}. Aquí tienes un resumen general del sistema.`,
    },
    personal: {
      title: "MANTENIMIENTO DEL PERSONAL",
      description: "Administra los trabajadores registrados del sistema.",
    },
    roles: {
      title: "MANTENIMIENTO DE ROLES",
      description: "Gestiona los roles y permisos asignados a los usuarios.",
    },
    opciones: {
      title: "MANTENIMIENTO DE OPCIONES",
      description: "Configura las opciones disponibles del sistema.",
    },
    servicios: { // 🔹 Información de header para servicios
      title: "MANTENIMIENTO DE SERVICIOS",
      description: "Administra los servicios disponibles en el sistema.",
    },
  };

  const renderPage = (activePage) => {
    switch (activePage) {
      case "inicio":
        return <PanelAdmin username={username} users={users} roles={roles} opciones={opciones} servicios={servicios} />;
      case "personal":
        return <Personal users={users} />;
      case "roles":
        return <Roles roles={roles} />;
      case "opciones":
        return <Opciones opciones={opciones} />;
      case "servicios": // 🔹 Render servicios
        return <Servicios servicios={servicios} />;
      default:
        return <PanelAdmin username={username} users={users} roles={roles} opciones={opciones} servicios={servicios} />;
    }
  };

  return (
    <PlantillaMenu
      username={username}
      sidebarItems={sidebarItems}
      headerInfo={headerInfo}
      headerBgColor="#D49E28"
      headerUserBgColor="#9F7721"
      headerTextColor="white"
      sidebarBgColor="#E4B757"
      sidebarTextColor="white"
      sidebarHoverColor="#FBCD69"
      sidebarLogoutBgColor="#CA9F43"
      sidebarLogoutHoverColor="#F88787"
      sidebarLogoutTextColor="#5B5353"
    >
      {(activePage, setActivePage) => renderPage(activePage)}
    </PlantillaMenu>
  );
}