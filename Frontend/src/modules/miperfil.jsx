import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import {FaEnvelope,FaPhone,FaUserTag,FaIdCard,FaCalendarAlt,FaLock,} from "react-icons/fa";
import Input from "../components/input";
import Button from "../components/button";
import StatusPopup from "../components/statuspopup";
import { getUsuarioActual } from "../services/authService";
import { getPacienteById, updatePaciente } from "../services/pacienteService";

export default function MiPerfil() {
  const usuario = getUsuarioActual();
  const idPaciente = usuario?.id_usuario || usuario?.id_paciente || null;

  const today = new Date().toISOString().split("T")[0]; // ✅ Definido

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      nombres: "",
      apellidoPaterno: "",
      apellidoMaterno: "",
      dni: "",
      fechadenacimiento: "",
      telefono: "",
      email: "",
      password: "",
      confirm: "",
    },
    mode: "onChange",
  });

  const [perfil, setPerfil] = useState(null);
  const [popup, setPopup] = useState({
    visible: false,
    type: "",
    title: "",
    message: "",
  });

  useEffect(() => {
    const fetchPerfil = async () => {
      try {
        const data = await getPacienteById(idPaciente);
        setPerfil(data);
        reset({
          nombres: data.nombre || "",
          apellidoPaterno: data.apellido_paterno || "",
          apellidoMaterno: data.apellido_materno || "",
          dni: data.dni || "",
          fechadenacimiento: data.fecha_nacimiento?.split("T")[0] || "",
          telefono: data.telefono || "",
          email: data.correo || "",
          password: "",
          confirm: "",
        });
      } catch (error) {
        console.error("Error al cargar perfil:", error);
        setPopup({
          visible: true,
          type: "error",
          title: "Error al cargar perfil",
          message:
            error?.response?.data?.error ||
            error?.response?.data?.message ||
            error?.response?.data?.detail ||
            "No se pudo cargar tu información personal.",
        });
      }
    };

    if (idPaciente && !perfil) fetchPerfil();
  }, [idPaciente, perfil, reset]);

  const onSubmit = async (data) => {
    if (data.password && data.password !== data.confirm) {
      setPopup({
        visible: true,
        type: "error",
        title: "Error de validación",
        message: "Las contraseñas no coinciden.",
      });
      return;
    }

    try {
      const payload = {
        nombre: data.nombres,
        apellido_paterno: data.apellidoPaterno,
        apellido_materno: data.apellidoMaterno,
        dni: data.dni,
        fecha_nacimiento: data.fechadenacimiento,
        correo: data.email,
        telefono: data.telefono,
        ...(data.password ? { contraseña: data.password } : {}),
      };

      // ✅ Aseguramos que updatePaciente siempre retorne algo
      const response = await updatePaciente(idPaciente, payload);

      setPopup({
        visible: true,
        type: "success",
        title: "Datos actualizados",
        message: "Tu información personal fue actualizada correctamente.",
      });

      reset({ ...data, password: "", confirm: "" }); // Limpiar contraseñas después de guardar
    } catch (error) {
      console.error("Error al actualizar:", error);
      setPopup({
        visible: true,
        type: "error",
        title: "Error al actualizar",
        message:
          error?.response?.data?.error ||
          error?.response?.data?.message ||
          error?.response?.data?.detail ||
          "Ocurrió un error al actualizar tus datos.",
      });
    }
  };

  // ✅ Cerrar popup automáticamente
  useEffect(() => {
    if (!popup.visible) return;
    const timer = setTimeout(() => {
      setPopup((prev) => ({ ...prev, visible: false }));
    }, 3000);
    return () => clearTimeout(timer);
  }, [popup.visible]);

  const inputFields = [
    {
      name: "nombres",
      placeholder: "Nombres",
      icon: <FaUserTag />,
      rules: {
        required: "El nombre es obligatorio",
        minLength: { value: 4, message: "Debe tener al menos 4 caracteres" },
        maxLength: { value: 20, message: "Debe tener menos de 20 caracteres" },
      },
    },
    {
      name: "apellidoPaterno",
      placeholder: "Apellido paterno",
      icon: <FaUserTag />,
      rules: {
        required: "El apellido paterno es obligatorio",
        minLength: { value: 4, message: "Debe tener al menos 4 caracteres" },
        maxLength: { value: 20, message: "Debe tener menos de 20 caracteres" },
      },
    },
    {
      name: "apellidoMaterno",
      placeholder: "Apellido materno",
      icon: <FaUserTag />,
      rules: {
        required: "El apellido materno es obligatorio",
        minLength: { value: 4, message: "Debe tener al menos 4 caracteres" },
        maxLength: { value: 20, message: "Debe tener menos de 20 caracteres" },
      },
    },
    {
      name: "dni",
      placeholder: "DNI",
      icon: <FaIdCard />,
      rules: {
        required: "El DNI es obligatorio",
        pattern: { value: /^[0-9]{8}$/, message: "Debe tener 8 dígitos numéricos" },
      },
    },
    {
      name: "fechadenacimiento",
      placeholder: "Fecha de nacimiento",
      icon: <FaCalendarAlt />,
      type: "date",
      rules: {
        required: "La fecha de nacimiento es obligatoria",
        validate: (v) => v <= today || "La fecha no puede ser futura",
      },
    },
    {
      name: "telefono",
      placeholder: "Teléfono",
      icon: <FaPhone />,
      rules: {
        required: "El teléfono es obligatorio",
        pattern: { value: /^[0-9]{9}$/, message: "Debe tener 9 dígitos numéricos" },
      },
    },
    {
      name: "email",
      placeholder: "Correo electrónico",
      icon: <FaEnvelope />,
      rules: {
        required: "El correo es obligatorio",
        pattern: { value: /^[^@]+@[^@]+\.[a-zA-Z]{2,}$/, message: "Correo electrónico no válido" },
      },
    },
    {
      name: "password",
      placeholder: "Nueva contraseña",
      icon: <FaLock />,
      type: "password",
      rules: { minLength: { value: 6, message: "Debe tener al menos 6 caracteres" } },
    },
    {
      name: "confirm",
      placeholder: "Confirmar contraseña",
      icon: <FaLock />,
      type: "password",
      rules: {
        validate: (value, formValues) =>
          value === formValues.password || "Las contraseñas no coinciden",
      },
    },
  ];

  return (
    <div className="bg-white rounded-xl shadow-lg p-8 max-w-3xl mx-auto relative">
      <h2 className="text-2xl font-bold text-center text-[#4E85EB] mb-6">MI PERFIL</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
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
              />
            )}
          />
        ))}

        <div className="col-span-2 mt-4">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="flex items-center justify-center gap-2">
                <span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" />
                Guardando...
              </div>
            ) : (
              "Guardar cambios"
            )}
          </Button>
        </div>
      </form>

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
