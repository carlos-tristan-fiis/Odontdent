import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { FaEnvelope, FaLock, FaIdCard, FaPhone, FaUserTag } from "react-icons/fa";
import Input from "../components/input";
import Button from "../components/button";
import StatusPopup from "../components/statuspopup";
import { registerUsuario } from "../services/authService";
import { Link } from "react-router-dom";

export default function Register() {
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: "",
      password: "",
      confirm: "",
      nombres: "",
      apellidoPaterno: "",
      apellidoMaterno: "",
      dni: "",
      fechadenacimiento: "",
      telefono: "",
    },
  });

  const [popup, setPopup] = useState({ visible: false, type: "success", title: "", message: "" });

  // 🔹 Fechas límite
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];

  const minBirthDate = new Date(today);
  minBirthDate.setFullYear(today.getFullYear() - 100); // límite inferior (máx 100 años atrás)
  const minDateStr = minBirthDate.toISOString().split("T")[0];

  const maxBirthDate = new Date(today);
  maxBirthDate.setFullYear(today.getFullYear() - 18); // 🔸 mínimo 18 años
  const maxDateStr = maxBirthDate.toISOString().split("T")[0];

  const onSubmit = async (data) => {
    try {
      // 🔹 Validación de contraseñas
      if (data.password !== data.confirm) {
        setError("confirm", { message: "Las contraseñas no coinciden" });
        setPopup({
          visible: true,
          type: "error",
          title: "Error en el formulario",
          message: "Las contraseñas deben coincidir.",
        });
        return;
      }

      // 🔹 Validación de fecha (no futura y mayor de 18)
      const inputDate = new Date(data.fechadenacimiento);
      const todayDate = new Date();
      const eighteenYearsAgo = new Date();
      eighteenYearsAgo.setFullYear(todayDate.getFullYear() - 18);

      inputDate.setHours(0, 0, 0, 0);
      todayDate.setHours(0, 0, 0, 0);
      eighteenYearsAgo.setHours(0, 0, 0, 0);

      if (inputDate > todayDate) {
        setError("fechadenacimiento", { message: "La fecha no puede ser futura" });
        setPopup({
          visible: true,
          type: "error",
          title: "Fecha inválida",
          message: "La fecha de nacimiento no puede ser futura.",
        });
        return;
      }

      if (inputDate > eighteenYearsAgo) {
        setError("fechadenacimiento", { message: "Debe tener al menos 18 años" });
        setPopup({
          visible: true,
          type: "error",
          title: "Edad mínima requerida",
          message: "Debe ser mayor de 18 años para registrarse.",
        });
        return;
      }

      // 🔹 Normalizar fecha
      const formattedDate = inputDate.toISOString().split("T")[0];

      const payload = {
        dni: data.dni,
        nombre: data.nombres,
        apellido_paterno: data.apellidoPaterno,
        apellido_materno: data.apellidoMaterno,
        fecha_nacimiento: formattedDate,
        correo: data.email,
        telefono: data.telefono,
        password: data.password,
        id_rol: 2,
      };

      const res = await registerUsuario(payload);

      setPopup({
        visible: true,
        type: "success",
        title: "Registro exitoso",
        message: res?.msg || "Usuario registrado correctamente.",
      });

      reset();
    } catch (err) {
      console.error("Error registro:", err);
      setPopup({
        visible: true,
        type: "error",
        title: "Error al registrar",
        message: err?.msg || err?.error || err?.message || "Error desconocido",
      });
    }
  };

  // 🔹 Configuración de campos
  const inputFields = [
    { name: "email", placeholder: "Correo", icon: <FaEnvelope />, rules: { required: "Correo requerido", pattern: { value: /\S+@\S+\.\S+/, message: "Correo inválido" } } },
    { name: "password", placeholder: "Contraseña", icon: <FaLock />, type: "password", rules: { required: "Contraseña requerida", minLength: { value: 6, message: "Mínimo 6 caracteres" } } },
    { name: "confirm", placeholder: "Confirmar contraseña", icon: <FaLock />, type: "password", rules: { required: "Confirmar contraseña" } },
    { name: "nombres", placeholder: "Nombres", icon: <FaUserTag />, rules: { required: "Campo requerido" } },
    { name: "apellidoPaterno", placeholder: "Apellido paterno", icon: <FaUserTag />, rules: { required: "Campo requerido" } },
    { name: "apellidoMaterno", placeholder: "Apellido materno", icon: <FaUserTag />, rules: { required: "Campo requerido" } },
    { name: "dni", placeholder: "DNI", icon: <FaIdCard />, rules: { required: "Campo requerido", pattern: { value: /^\d{8}$/, message: "DNI debe tener 8 dígitos" } } },
    {
      name: "fechadenacimiento",
      placeholder: "Fecha de nacimiento",
      type: "date",
      rules: {
        required: "Requerido",
        validate: (v) => {
          if (!v) return "Requerido";
          const inputDate = new Date(v);
          const todayDate = new Date();
          const eighteenYearsAgo = new Date();
          eighteenYearsAgo.setFullYear(todayDate.getFullYear() - 18);

          inputDate.setHours(0, 0, 0, 0);
          todayDate.setHours(0, 0, 0, 0);
          eighteenYearsAgo.setHours(0, 0, 0, 0);

          if (inputDate > todayDate) return "La fecha no puede ser futura";
          if (inputDate > eighteenYearsAgo) return "Debe tener al menos 18 años";
          return true;
        },
      },
    },
    { name: "telefono", placeholder: "Teléfono", icon: <FaPhone />, rules: { required: "Campo requerido", pattern: { value: /^\d{9}$/, message: "Teléfono debe tener 9 dígitos" } } },
  ];

  return (
    <div className="min-h-screen w-full grid grid-cols-5 bg-[url('/fondo.jpg')] bg-cover bg-center">
      <div className="col-span-3" />
      <div className="col-span-2 flex items-center justify-center bg-white bg-opacity-90 min-h-screen shadow-lg p-8 relative">

        <Link
          to="/"
          className="absolute top-4 left-4 px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-100 transition"
        >
          Volver a Inicio
        </Link>

        <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-md flex flex-col gap-4">
          <img src="/logo.jpg" alt="Logo" className="w-20 h-20 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-center text-[#4495C0]">REGISTRARSE</h2>
          <p className="text-sm text-center text-gray-700 mb-4">Complete el formulario para registrarse</p>

          <div className="grid grid-cols-2 gap-4">
            {inputFields.map((field) => (
              <Controller
                key={field.name}
                name={field.name}
                control={control}
                rules={field.rules}
                render={({ field: controllerField, fieldState: { error } }) => (
                  <Input
                    {...controllerField}
                    type={field.type || "text"}
                    placeholder={field.placeholder}
                    icon={field.icon}
                    error={error}
                    min={field.name === "fechadenacimiento" ? minDateStr : undefined}
                    max={field.name === "fechadenacimiento" ? maxDateStr : undefined}
                  />
                )}
              />
            ))}
          </div>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Registrando..." : "Registrar"}
          </Button>

          <p className="text-sm text-center text-gray-700 mt-2">
            ¿Ya tienes una cuenta?{" "}
            <Link to="/login" className="font-bold hover:underline text-[#4495C0]">
              Inicia sesión
            </Link>
          </p>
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
