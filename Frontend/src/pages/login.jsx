import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { FaUser, FaLock } from "react-icons/fa";
import Input from "../components/input";
import Button from "../components/button";
import { Link, useNavigate } from "react-router-dom";
import { loginUsuario } from "../services/authService";
import StatusPopup from "../components/statuspopup";

export default function Login() {
  const navigate = useNavigate();

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { correo: "", password: "" },
  });

  const [popup, setPopup] = useState({
    visible: false,
    type: "success",
    title: "",
    message: "",
  });

  const onSubmit = async (data) => {
    try {
      const res = await loginUsuario(data);
      localStorage.setItem("usuario", JSON.stringify(res));

      setPopup({
        visible: true,
        type: "success",
        title: "¡Éxito!",
        message: res?.msg || "Inicio de sesión exitoso",
      });
    } catch (err) {
      console.error("Error login:", err);

      let popupMsg = "Error al iniciar sesión";

      if (err?.status) {
        switch (err.status) {
          case 401:
            setError("password", { message: "Contraseña incorrecta" });
            popupMsg = "Contraseña incorrecta";
            break;
          case 403:
            setError("correo", { message: "Usuario inactivo o suspendido" });
            popupMsg = "Usuario inactivo o suspendido";
            break;
          case 404:
            setError("correo", { message: "Correo no registrado" });
            popupMsg = "Correo no registrado";
            break;
          default:
            popupMsg = err.msg || "Error desconocido";
        }
      }

      setPopup({
        visible: true,
        type: "error",
        title: "Error",
        message: popupMsg,
      });
    }
  };

  const handlePopupClose = () => {
    setPopup((prev) => ({ ...prev, visible: false }));
    if (popup.type === "success") {
      const usuario = JSON.parse(localStorage.getItem("usuario"));
      if (usuario?.id_rol === 1) navigate("/menuAdmin");
      else if (usuario?.id_rol === 2) navigate("/menuPaciente");
      else if (usuario?.id_rol === 3) navigate("/menuRecepcionista");
      else if (usuario?.id_rol === 4) navigate("/menuDoctor");
      else navigate("/");
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-5 bg-[url('/fondo.jpg')] bg-cover bg-center">
      <div className="col-span-3" />

      <div className="col-span-2 flex items-center justify-center bg-white bg-opacity-80 min-h-screen shadow-lg p-8 relative">

        <Link
          to="/"
          className="absolute top-4 left-4 px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-100 transition"
        >
          Volver a Inicio
        </Link>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="w-full max-w-md flex flex-col gap-4 text-black animate-fadeIn"
        >
          <img src="/logo.jpg" alt="Logo" className="w-20 h-20 mx-auto mb-4" />

          <h2 className="text-3xl font-bold text-center text-[#4495C0]">
            INICIAR SESIÓN
          </h2>
          <p className="text-base text-center text-gray-700">
            Hola, bienvenido al sistema de <strong>Odontdent</strong>.
            Inicie sesión con sus credenciales.
          </p>

          {/* Correo */}
          <Controller
            name="correo"
            control={control}
            rules={{
              required: "Correo requerido",
              pattern: {
                value: /\S+@\S+\.\S+/,
                message: "Correo inválido",
              },
            }}
            render={({ field, fieldState: { error } }) => (
              <Input
                {...field}
                placeholder="Correo"
                icon={<FaUser />}
                error={error}
                autoComplete="username"
              />
            )}
          />

          {/* Contraseña */}
          <Controller
            name="password"
            control={control}
            rules={{
              required: "Contraseña requerida",
              minLength: {
                value: 6,
                message: "Mínimo 6 caracteres",
              },
            }}
            render={({ field, fieldState: { error } }) => (
              <Input
                {...field}
                type="password"
                placeholder="Contraseña"
                icon={<FaLock />}
                error={error}
                autoComplete="current-password"
              />
            )}
          />

          {/* ❤️ Aquí agrego el enlace funcional */}
          <div className="text-right text-sm font-bold text-[#4495C0] hover:underline">
            <Link to="/recuperar-password">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Ingresando..." : "Iniciar sesión"}
          </Button>

          <p className="text-sm text-center text-gray-700">
            ¿No tienes una cuenta aún?{" "}
            <Link
              to="/register"
              className="font-bold hover:underline text-[#4495C0]"
            >
              Regístrate
            </Link>
          </p>
        </form>
      </div>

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
