import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { restablecerPassword } from "../services/authService";
import Input from "../components/input";
import Button from "../components/button";
import StatusPopup from "../components/statuspopup";

export default function RestablecerPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const correo = location.state?.correo || "";

  const [password1, setPassword1] = useState("");
  const [password2, setPassword2] = useState("");
  const [popup, setPopup] = useState({
    visible: false,
    type: "",
    title: "",
    message: ""
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password1 !== password2) {
      setPopup({
        visible: true,
        type: "error",
        title: "Error",
        message: "Las contraseñas no coinciden"
      });
      return;
    }

    try {
      const res = await restablecerPassword(correo, password1);

      setPopup({
        visible: true,
        type: "success",
        title: "Éxito",
        message: "Contraseña actualizada correctamente"
      });

      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (err) {
      setPopup({
        visible: true,
        type: "error",
        title: "Error",
        message: err.msg || "No se pudo actualizar la contraseña"
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[url('/fondo.jpg')] bg-cover">

      <div className="bg-white bg-opacity-90 p-8 rounded-xl shadow-xl w-full max-w-md relative">

        {/* Botón Volver (ESQUINA DERECHA) */}
        <Link
          to="/verificar-codigo"
          state={{ correo }}
          className="absolute top-4 right-2 px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-200 transition"

        >
          Volver
        </Link>

        <h2 className="text-2xl font-bold text-center text-[#4495C0] mb-4">
          Restablecer Contraseña
        </h2>

        <p className="text-center mb-4 text-gray-700">
          Establece la nueva contraseña para: <strong>{correo}</strong>
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            type="password"
            placeholder="Nueva contraseña"
            value={password1}
            onChange={(e) => setPassword1(e.target.value)}
          />

          <Input
            type="password"
            placeholder="Repetir contraseña"
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
          />

          <Button type="submit">Guardar contraseña</Button>
        </form>
      </div>

      {popup.visible && (
        <StatusPopup
          type={popup.type}
          title={popup.title}
          message={popup.message}
          onClose={() => setPopup({ ...popup, visible: false })}
        />
      )}
    </div>
  );
}
