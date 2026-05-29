import { useEffect, useState } from "react";
import { FaUsers, FaUserShield, FaCogs, FaStethoscope } from "react-icons/fa";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function PanelPrincipal({ username }) {
  const [personalCount, setPersonalCount] = useState(0);
  const [roleCount, setRoleCount] = useState(0);
  const [opcionCount, setOpcionCount] = useState(0);
  const [servicioCount, setServicioCount] = useState(0);

  // Solo roles permitidos para “personal”: 1, 3, 4
  const ALLOWED_ROLES = [1, 3, 4];

  // =========================
  // Función para cargar todos los contadores
  // =========================
  const fetchCounters = async () => {
    try {
      // Personal
      const usersRes = await fetch(`${API_URL}/usuarios`);
      const usersData = await usersRes.json();
      setPersonalCount(usersData.filter(u => ALLOWED_ROLES.includes(u.id_rol)).length);

      // Roles
      const rolesRes = await fetch(`${API_URL}/roles`);
      const rolesData = await rolesRes.json();
      setRoleCount(Array.isArray(rolesData) ? rolesData.length : 0);

      // Opciones
      const opcionesRes = await fetch(`${API_URL}/opciones`);
      const opcionesData = await opcionesRes.json();
      setOpcionCount(Array.isArray(opcionesData) ? opcionesData.length : 0);

      // Servicios
      const serviciosRes = await fetch(`${API_URL}/servicios`);
      const serviciosData = await serviciosRes.json();
      setServicioCount(Array.isArray(serviciosData) ? serviciosData.length : 0);

    } catch (err) {
      console.error("Error cargando contadores:", err);
    }
  };

  // =========================
  // Cargar contadores al montar y cada X segundos
  // =========================
  useEffect(() => {
    fetchCounters(); // Primer fetch al montar

    const interval = setInterval(() => {
      fetchCounters();
    }, 5000); // refresco cada 5 segundos

    return () => clearInterval(interval); // limpiar al desmontar
  }, []);

  return (
    <div className="p-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8 mt-4">
        <div className="bg-white p-6 rounded-2xl shadow flex items-center gap-4">
          <FaUsers className="text-blue-500 text-4xl" />
          <div>
            <h3 className="font-semibold">Personal</h3>
            <p className="text-2xl">{personalCount}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow flex items-center gap-4">
          <FaUserShield className="text-green-500 text-4xl" />
          <div>
            <h3 className="font-semibold">Roles</h3>
            <p className="text-2xl">{roleCount}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow flex items-center gap-4">
          <FaCogs className="text-purple-500 text-4xl" />
          <div>
            <h3 className="font-semibold">Opciones</h3>
            <p className="text-2xl">{opcionCount}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow flex items-center gap-4">
          <FaStethoscope className="text-red-500 text-4xl" />
          <div>
            <h3 className="font-semibold">Servicios</h3>
            <p className="text-2xl">{servicioCount}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
