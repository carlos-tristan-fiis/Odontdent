import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { verificarCodigo } from "../services/authService";
import Input from "../components/input";
import Button from "../components/button";
import StatusPopup from "../components/statuspopup";

export default function VerificarCodigo() {
  const navigate = useNavigate();
  const location = useLocation();
  const correo = location.state?.correo || "";

  const [codigo, setCodigo] = useState("");
  const [popup, setPopup] = useState({
    visible: false,
    type: "",
    title: "",
    message: ""
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await verificarCodigo(correo, codigo);

      setPopup({
        visible: true,
        type: "success",
        title: "Código válido",
        message: "Puedes continuar para restablecer tu contraseña"
      });

      setTimeout(() => {
        navigate("/restablecer-password", { state: { correo } });
      }, 1500);

    } catch (err) {
      setPopup({
        visible: true,
        type: "error",
        title: "Error",
        message: err.msg || "Código incorrecto"
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[url('/fondo.jpg')] bg-cover">

      <div className="bg-white bg-opacity-90 p-8 rounded-xl shadow-xl w-full max-w-md relative">

        {/* Botón volver */}
        <Link
          to="/recuperar-password"
          className="absolute top-4 left-4 px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-200 transition"
        >
          Volver
        </Link>

        <h2 className="text-2xl font-bold text-center text-[#4495C0] mb-4">
          Verificar Código
        </h2>

        <p className="text-center mb-4 text-gray-700">
          Ingresa el código enviado a <strong>{correo}</strong>
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            placeholder="Código de 6 dígitos"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            maxLength={6}
          />

          <Button type="submit">Verificar</Button>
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
