import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { obtenerPacientes } from "../services/pacienteService";
import { motion } from "framer-motion";

export default function ListarPacientes() {
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔹 Cargar lista de pacientes al iniciar
  useEffect(() => {
    const cargarPacientes = async () => {
      try {
        const data = await obtenerPacientes();
        setPacientes(data);
      } catch (error) {
        console.error("❌ Error al cargar pacientes:", error);
        toast.error("No se pudieron cargar los pacientes.");
      } finally {
        setLoading(false);
      }
    };
    cargarPacientes();
  }, []);

  return (
    <div className="max-w-7xl mx-auto bg-white p-8 rounded-2xl shadow-xl border border-purple-200">
      <motion.h2
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-3xl font-extrabold text-purple-700 text-center mb-8"
      >
        👩‍⚕️ Lista de Pacientes
      </motion.h2>

      {loading ? (
        <p className="text-center text-purple-500 animate-pulse">
          Cargando pacientes...
        </p>
      ) : pacientes.length === 0 ? (
        <p className="text-center text-gray-500">No hay pacientes registrados.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg shadow-md border border-purple-100">
          <table className="min-w-full bg-white rounded-lg">
            <thead className="bg-gradient-to-r from-purple-200 to-purple-400">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 uppercase">
                  Nombre
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 uppercase">
                  Correo
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 uppercase">
                  Alergias
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 uppercase">
                  Observaciones Médicas
                </th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 uppercase">
                  Fecha de Registro
                </th>
              </tr>
            </thead>
            <tbody>
              {pacientes.map((paciente) => (
                <motion.tr
                  key={paciente.id_paciente || Math.random()}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="border-b border-purple-100 hover:bg-purple-50 transition-colors duration-300"
                >
                  <td className="px-4 py-2 text-gray-700">{paciente.nombre}</td>
                  <td className="px-4 py-2 text-gray-700">{paciente.correo}</td>
                  <td className="px-4 py-2 text-gray-700">
                    {paciente.alergias || "—"}
                  </td>
                  <td className="px-4 py-2 text-gray-700">
                    {paciente.observaciones_medicas || "—"}
                  </td>
                  <td className="px-4 py-2 text-center text-gray-700">
                    {paciente.fecha_registro
                      ? new Date(paciente.fecha_registro).toLocaleDateString()
                      : "—"}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
