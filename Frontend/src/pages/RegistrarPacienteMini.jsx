import { useForm, Controller } from "react-hook-form";
import { FaEnvelope, FaLock, FaIdCard, FaPhone, FaUserTag } from "react-icons/fa";
import Input from "../components/input";
import Button from "../components/button";
import { registerUsuario } from "../services/authService";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StatusPopup from "../components/statuspopup"; // ← IMPORTANTE

export default function RegistrarPacienteMini({ onPacienteRegistrado }) {

  const navigate = useNavigate();

  const { control, handleSubmit, setError, reset, formState: { isSubmitting } } = useForm({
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

  // POPUP ACTUALIZADO (igual al login)
  const [popup, setPopup] = useState({
    visible: false,
    type: "success",
    title: "",
    message: "",
  });

  const today = new Date();
  const minBirthDate = new Date(today);
  minBirthDate.setFullYear(today.getFullYear() - 100);
  const minDateStr = minBirthDate.toISOString().split("T")[0];

  const maxBirthDate = new Date(today);
  maxBirthDate.setFullYear(today.getFullYear() - 18);
  const maxDateStr = maxBirthDate.toISOString().split("T")[0];

  const onSubmit = async (data) => {
    try {
      if (data.password !== data.confirm) {
        setError("confirm", { message: "Las contraseñas no coinciden" });
        return;
      }

      const inputDate = new Date(data.fechadenacimiento);
      const todayDate = new Date();
      const eighteenYearsAgo = new Date();
      eighteenYearsAgo.setFullYear(todayDate.getFullYear() - 18);

      if (inputDate > todayDate) {
        setError("fechadenacimiento", { message: "La fecha no puede ser futura" });
        return;
      }
      if (inputDate > eighteenYearsAgo) {
        setError("fechadenacimiento", { message: "Debe tener al menos 18 años" });
        return;
      }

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

      // MOSTRAR POPUP DE ÉXITO
      setPopup({
        visible: true,
        type: "success",
        title: "¡Paciente Registrado!",
        message: "El paciente fue registrado correctamente.",
      });

      reset();

      if (onPacienteRegistrado) onPacienteRegistrado(res.paciente);

    } catch (error) {
      console.error("Error:", error);

      // MOSTRAR POPUP DE ERROR
      setPopup({
        visible: true,
        type: "error",
        title: "Error",
        message: "No se pudo registrar al paciente.",
      });
    }
  };

  const handlePopupClose = () => {
    setPopup((prev) => ({ ...prev, visible: false }));
  };

  const fields = [
    { name: "email", placeholder: "Correo", icon: <FaEnvelope />, rules: { required: "Correo requerido" } },
    { name: "password", placeholder: "Contraseña", icon: <FaLock />, type: "password", rules: { required: "Requerido" } },
    { name: "confirm", placeholder: "Confirmar contraseña", icon: <FaLock />, type: "password", rules: { required: "Requerido" } },
    { name: "nombres", placeholder: "Nombres", icon: <FaUserTag />, rules: { required: "Requerido" } },
    { name: "apellidoPaterno", placeholder: "Apellido paterno", icon: <FaUserTag />, rules: { required: "Requerido" } },
    { name: "apellidoMaterno", placeholder: "Apellido materno", icon: <FaUserTag />, rules: { required: "Requerido" } },
    { name: "dni", placeholder: "DNI", icon: <FaIdCard />, rules: { required: "Requerido", pattern: { value: /^\d{8}$/, message: "8 dígitos" } } },
    { name: "fechadenacimiento", placeholder: "Fecha nacimiento", type: "date", rules: { required: "Requerido" }, min: minDateStr, max: maxDateStr },
    { name: "telefono", placeholder: "Teléfono", icon: <FaPhone />, rules: { required: "Requerido", pattern: { value: /^\d{9}$/, message: "9 dígitos" } } },
  ];

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center bg-cover bg-center p-6"
      style={{ backgroundImage: "url('/img/background-clinica.jpg')" }}
    >
      <div className="p-8 bg-white/90 backdrop-blur-xl shadow-2xl rounded-3xl border border-gray-200 w-full max-w-3xl">
        <h3 className="text-3xl font-bold text-purple-700 mb-6 text-center">
          Registrar Nuevo Paciente
        </h3>

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
          {fields.map((field) => (
            <Controller
              key={field.name}
              name={field.name}
              control={control}
              rules={field.rules}
              render={({ field: ctrl, fieldState: { error } }) => (
                <div className="flex flex-col col-span-2 sm:col-span-1">
                  <Input
                    {...ctrl}
                    type={field.type || "text"}
                    placeholder={field.placeholder}
                    icon={field.icon}
                    error={error}
                    min={field.min}
                    max={field.max}
                  />
                  {error && <span className="text-red-500 text-xs">{error.message}</span>}
                </div>
              )}
            />
          ))}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Registrando..." : "Registrar Paciente"}
          </Button>
        </form>

        {/* BOTÓN VOLVER */}
        <div className="flex justify-center mt-4">
          <Button
            onClick={() => navigate("/menurecepcionista")}
            bgColor="#888"
            hoverColor="#555"
          >
            Volver al Menú
          </Button>
        </div>
      </div>

      {/* POPUP MODERNO */}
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
