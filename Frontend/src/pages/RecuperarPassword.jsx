import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { FaEnvelope } from "react-icons/fa";
import Input from "../components/input";
import Button from "../components/button";
import { Link, useNavigate } from "react-router-dom";
import StatusPopup from "../components/statuspopup";
import { enviarCodigoRecuperacion } from "../services/authService";

export default function RecuperarPassword() {
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting }
  } = useForm({
    defaultValues: { correo: "" }
  });

  const navigate = useNavigate();

  const [popup, setPopup] = useState({
    visible: false,
    type: "success",
    title: "",
    message: ""
  });

  const onSubmit = async (data) => {
    try {
      const res = await enviarCodigoRecuperacion(data.correo);

      setPopup({
        visible: true,
        type: "success",
        title: "Código enviado",
        message: res.msg || "Revisa tu correo para continuar con la recuperación."
      });

      // 👉 Redirigir automáticamente a verificación de código
      setTimeout(() => {
        navigate("/verificar-codigo", {
          state: { correo: data.correo }
        });
      }, 1200);

    } catch (err) {
      console.error("Error:", err);

      if (err.status === 404) {
        setError("correo", { message: "Correo no registrado" });
      }

      setPopup({
        visible: true,
        type: "error",
        title: "Error",
        message: err.msg || "No se pudo enviar el código"
      });
    }
  };

  const handlePopupClose = () => {
    setPopup((prev) => ({ ...prev, visible: false }));
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-5 bg-[url('/fondo.jpg')] bg-cover bg-center">

      {/* Fondo izquierda */}
      <div className="col-span-3" />

      {/* Formulario */}
      <div className="col-span-2 flex items-center justify-center bg-white bg-opacity-80 min-h-screen shadow-lg p-8 relative">

        {/* Botón volver */}
        <Link
          to="/login"
          className="absolute top-4 left-4 px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-100 transition"
        >
          Volver
        </Link>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="w-full max-w-md flex flex-col gap-4 text-black animate-fadeIn"
        >
          <img src="/logo.jpg" alt="Logo" className="w-20 h-20 mx-auto mb-4" />

          <h2 className="text-3xl font-bold text-center text-[#4495C0]">
            Recuperar Contraseña
          </h2>
          <p className="text-base text-center text-gray-700">
            Ingresa tu correo y te enviaremos un código para restablecer tu contraseña.
          </p>

          {/* Campo del correo */}
          <Controller
            name="correo"
            control={control}
            rules={{
              required: "Correo requerido",
              pattern: {
                value: /\S+@\S+\.\S+/,
                message: "Correo inválido"
              }
            }}
            render={({ field, fieldState: { error } }) => (
              <Input
                {...field}
                placeholder="Correo"
                icon={<FaEnvelope />}
                error={error}
                autoComplete="email"
              />
            )}
          />

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Enviando..." : "Enviar código"}
          </Button>

          <p className="text-center text-sm text-gray-700">
            ¿Recordaste tu contraseña?{" "}
            <Link className="text-[#4495C0] font-bold hover:underline" to="/login">
              Iniciar sesión
            </Link>
          </p>
        </form>
      </div>

      {/* Popup */}
      {popup.visible && (
        <StatusPopup
          type={popup.type}
          title={popup.title}
          message={popup.message}
          onClose={handlePopupClose}
        />
      )}
    </div>
  );
}
