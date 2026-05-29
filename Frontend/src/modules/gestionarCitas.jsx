import { useEffect, useState } from "react";
import { FaCheck, FaTimes, FaEdit, FaBan } from "react-icons/fa";
import Swal from "sweetalert2";

export default function GestionarCitas() {
  const [citas, setCitas] = useState([]);
  const [loading, setLoading] = useState(true);
const [filtroEstado, setFiltroEstado] = useState("PENDIENTE");

  // ===========================
  // 🔹 Cargar citas
  // ===========================
  const cargarCitas = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/citas/");
      const data = await response.json();
      setCitas(data);
    } catch (error) {
      Swal.fire("Error", "No se pudieron cargar las citas", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarCitas();
  }, []);

  // ===========================
  // 🔹 Filtrado
  // ===========================
  const citasFiltradas = citas.filter((c) =>
    filtroEstado === "TODAS" ? true : c.estado === filtroEstado
  );

  // ===========================
  // 🔹 Confirmar cita
  // ===========================
  const confirmarCita = async (id) => {
    try {
      const confirm = await Swal.fire({
        title: "¿Confirmar esta cita?",
        text: "La cita será marcada como CONFIRMADA.",
        icon: "question",
        showCancelButton: true,
        confirmButtonColor: "#7E57C2",
        cancelButtonColor: "#D32F2F",
        confirmButtonText: "Sí, confirmar",
      });

      if (!confirm.isConfirmed) return;

      const response = await fetch(`http://localhost:5000/api/citas/${id}/confirmar`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.mensaje || "Error al confirmar la cita");
      }

      if (data.emailSent === false) {
        Swal.fire(
          "Cita confirmada",
          "La cita fue actualizada, pero el correo NO pudo enviarse.",
          "warning"
        );
      } else {
        Swal.fire("Cita confirmada", "El paciente fue notificado.", "success");
      }

      cargarCitas();
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  // ===========================
  // 🔹 Rechazar cita
  // ===========================
  const rechazarCita = async (id) => {
    const { value: motivo } = await Swal.fire({
      title: "Rechazar cita",
      input: "text",
      inputLabel: "Motivo del rechazo:",
      inputPlaceholder: "Ej. El doctor no está disponible",
      showCancelButton: true,
      confirmButtonColor: "#AB47BC",
    });

    if (!motivo) return;

    try {
      const response = await fetch(`http://localhost:5000/api/citas/${id}/rechazar`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ observacion: motivo }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data?.mensaje || "Error al rechazar la cita");

      if (data.emailSent === false) {
        Swal.fire(
          "Cita rechazada",
          "Se actualizó la cita, pero el correo NO pudo enviarse.",
          "warning"
        );
      } else {
        Swal.fire("Cita rechazada", "El paciente fue notificado.", "info");
      }

      cargarCitas();
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  // ===========================
  // 🔹 Modificar cita
  // ===========================
  const modificarCita = async (cita) => {
    const fechaCompleta = new Date(`${cita.fecha_cita}T${cita.hora_cita}`);
    if (fechaCompleta < new Date()) {
      return Swal.fire("No permitido", "No se pueden modificar citas pasadas.", "warning");
    }

    const { value: form } = await Swal.fire({
      title: "Modificar cita",
      html: `
        <label>📅 Nueva fecha:</label>
        <input id="swal-fecha" type="date" class="swal2-input" value="${cita.fecha_cita}">

        <label>⏰ Nueva hora:</label>
        <input id="swal-hora" type="time" class="swal2-input" value="${cita.hora_cita}">

        <label>📝 Observación:</label>
        <input id="swal-obs" type="text" class="swal2-input" placeholder="Motivo del cambio">
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: "#7E57C2",
      preConfirm: () => ({
        fecha_cita: document.getElementById("swal-fecha").value,
        hora_cita: document.getElementById("swal-hora").value,
        observacion: document.getElementById("swal-obs").value,
      }),
    });

    if (!form) return;

    try {
      const response = await fetch(`http://localhost:5000/api/citas/${cita.id_cita}/editar`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data?.mensaje || "Error al modificar");

      if (data.emailSent === false) {
        Swal.fire(
          "Cita modificada",
          "Se modificó la cita, pero el correo NO pudo enviarse.",
          "warning"
        );
      } else {
        Swal.fire("Cita modificada", "El paciente fue notificado.", "success");
      }

      cargarCitas();
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  // ===========================
  // 🔹 Cancelar cita
  // ===========================
  const cancelarCita = async (id) => {
    const { value: motivo } = await Swal.fire({
      title: "Cancelar cita",
      text: "Esta acción eliminará la cita del sistema.",
      input: "text",
      inputLabel: "Motivo de la cancelación",
      inputPlaceholder: "Ej. Paciente no puede asistir",
      showCancelButton: true,
      confirmButtonColor: "#D32F2F",
      cancelButtonColor: "#9E9E9E",
      confirmButtonText: "Cancelar cita",
    });

    if (!motivo) return;

    try {
      const response = await fetch(`http://localhost:5000/api/citas/${id}/cancelar`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivo }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data?.mensaje || "Error al cancelar la cita");

      if (data.emailSent === false) {
        Swal.fire(
          "Cita cancelada",
          "La cita fue eliminada, pero el correo NO pudo enviarse.",
          "warning"
        );
      } else {
        Swal.fire("Cita cancelada", "El paciente fue notificado.", "success");
      }

      cargarCitas();
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  // ===========================
  // 🔹 Renderizado
  // ===========================
  return (
    <div className="p-6 bg-purple-50 min-h-screen rounded-lg">
      <h2 className="text-2xl font-bold text-purple-800 mb-4">
        Gestión de Citas
      </h2>

      {/* Filtro */}
      <div className="mb-4">
        <label className="mr-2 font-bold text-purple-800">Filtrar por estado:</label>
        <select
          className="border p-2 rounded bg-white"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
        >
          <option value="TODAS">Todas</option>
          <option value="PENDIENTE">Pendientes</option>
          <option value="CONFIRMADA">Confirmadas</option>
          <option value="RECHAZADA">Rechazadas</option>
          <option value="CANCELADA">Canceladas</option>
        </select>
      </div>

      {/* Tabla */}
      {loading ? (
        <p className="text-gray-500">Cargando citas...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border border-purple-200 bg-white rounded-lg shadow-md">
            <thead className="bg-purple-200 text-purple-900">
              <tr>
                <th className="px-4 py-2">Paciente</th>
                <th className="px-4 py-2">Servicio</th>
                <th className="px-4 py-2">Fecha</th>
                <th className="px-4 py-2">Hora</th>
                <th className="px-4 py-2">Estado</th>
                <th className="px-4 py-2">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {citasFiltradas.map((cita) => (
                <tr key={cita.id_cita} className="border-t hover:bg-purple-50">
                  <td className="px-4 py-2 text-center">{cita.paciente}</td>
                  <td className="px-4 py-2 text-center">{cita.servicio}</td>
                  <td className="px-4 py-2 text-center">{cita.fecha_cita}</td>
                  <td className="px-4 py-2 text-center">{cita.hora_cita}</td>
                  <td className="px-4 py-2 text-center">{cita.estado}</td>

                  <td className="px-4 py-2 text-center flex justify-center gap-3">
                    {["PENDIENTE", "CONFIRMADA"].includes(cita.estado) && (
                      <>
                        <button
                          onClick={() => confirmarCita(cita.id_cita)}
                          className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-full"
                        >
                          <FaCheck />
                        </button>

                        <button
                          onClick={() => rechazarCita(cita.id_cita)}
                          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-full"
                        >
                          <FaTimes />
                        </button>

                        <button
                          onClick={() => cancelarCita(cita.id_cita)}
                          className="bg-gray-700 hover:bg-gray-800 text-white px-3 py-1 rounded-full"
                        >
                          <FaBan />
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => modificarCita(cita)}
                      className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1 rounded-full"
                    >
                      <FaEdit />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>
      )}
    </div>
  );
}
