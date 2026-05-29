import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function Inicio() {
  const [servicios, setServicios] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchServicios = async () => {
      try {
        const res = await fetch(`${API_URL}/servicios/?estado=ACTIVO`);
        if (!res.ok) throw new Error("Error al cargar servicios");
        const data = await res.json();
        setServicios(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchServicios();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white font-sans text-[#2B4C5A]">
      {/* ENCABEZADO */}
      <header className="w-full border-b border-gray-300 flex justify-between items-center px-8 py-4">
        {/* Logo y nombre */}
        <div className="flex items-center gap-3">
          <div className="w-20 h-20 rounded-full flex items-center justify-center">
            <img src="/logo.jpg" alt="Logo" className="w-20 h-20 mx-auto mb-4" />
          </div>
          <h1 className="text-2xl font-bold text-[#4F7B8E] tracking-wide">ODONTDENT</h1>
        </div>

        {/* Botones */}
        <div className="flex gap-3">
          <Link
            to="/login"
            className="px-5 py-2 border border-[#2B4C5A] rounded-lg text-[#2B4C5A] font-semibold hover:bg-[#2B4C5A] hover:text-white transition"
          >
            INICIAR SESIÓN
          </Link>
          <Link
            to="/register"
            className="px-5 py-2 border border-[#2B4C5A] rounded-lg text-[#2B4C5A] font-semibold hover:bg-[#2B4C5A] hover:text-white transition"
          >
            REGISTRARSE
          </Link>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 px-6 md:px-16 py-10">
        {/* Bienvenida */}
        <section className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between mb-12">
          <div className="flex-1">
            <h2 className="text-4xl font-bold mb-3 text-[#2B4C5A]">
              Bienvenido a <span className="text-[#4F7B8E]">Odontdent</span>
            </h2>
            <p className="text-lg text-gray-600 mb-6">
              Citas rápidas con expertos certificados
            </p>
          </div>

          {/* Imagen de bienvenida */}
          <div className="flex-1 flex justify-center">
            <img
              src="/inicio.jpg"
              alt="Odontdent presentación"
              className="rounded-md shadow-md w-[350px] md:w-[420px] object-cover"
            />
          </div>
        </section>

        {/* Servicios */}
        <section className="max-w-6xl mx-auto text-center mb-16">
          <h3 className="text-2xl font-bold text-[#4F7B8E] mb-8">
            Conoce nuestros servicios:
          </h3>

          {loading ? (
            <p>Cargando servicios...</p>
          ) : servicios.length === 0 ? (
            <p>No hay servicios disponibles.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
              {servicios.map((s) => (
                <div
                  key={s.id_servicio}
                  className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-lg p-4 transition"
                >
                  {/* <img
                    src="/servicio.png"
                    alt={s.nombre_servicio}
                    className="w-full h-24 object-cover rounded-md mb-3"
                  />*/}
                  <h4 className="font-semibold text-[#4F7B8E] text-sm mb-1">
                    {s.nombre_servicio}
                  </h4>
                  <p className="text-left text-gray-500 text-xs">
                    {s.descripcion_servicio || "Descripción genérica"}
                  </p>
                  <p className="text-gray-700 font-semibold mt-1">
                    S/.{parseFloat(s.precio).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Misión y Visión */}
        <section className="w-full text-left px-6 md:px-24">
          <div className="mb-10">
            <h3 className="text-4xl font-bold text-[#4F7B8E] mb-4">Misión:</h3>
            <p className="text-gray-700 leading-relaxed text-xl pl-12">
              Brindar servicios odontológicos de alta calidad, seguros y centrados en la experiencia del paciente, mediante profesionales calificados, tecnologías actualizadas y protocolos basados en evidencia. Buscamos prevenir y tratar enfermedades bucales, mejorar la salud y la confianza de las personas, y ofrecer atención accesible, ética y respetuosa en cada consulta.
            </p>
          </div>

          <div>
            <h3 className="text-4xl font-bold text-[#4F7B8E] mb-4">Visión:</h3>
            <p className="text-gray-700 leading-relaxed text-xl pl-12">
              Ser reconocidos como la clínica dental de referencia en la región por la excelencia clínica, la confianza de nuestros pacientes y la innovación en servicios. En cinco años, queremos expandir el acceso a tratamientos especializados, liderar en prácticas seguras y sostenibles; y consolidarnos como un equipo que mejora la salud bucal y la calidad de vida de nuestra comunidad.
            </p>
          </div>
        </section>
      </main>

      {/* PIE DE PÁGINA */}
      <footer className="bg-[#4F7B8E] text-white text-center p-4 mt-12">
        <p>
          &copy; {new Date().getFullYear()} Odontdent — Todos los derechos reservados
        </p>
      </footer>
    </div>
  );
}
