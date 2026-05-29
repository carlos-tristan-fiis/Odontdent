import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import Input from "./input";
import Button from "./button";

export default function PlantillaForm({
  fields = [],
  defaultValues = {},
  onSubmit,
  onCancel,
  title = "Formulario",
  isEditing = false,
}) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const handleFormSubmit = (data) => {
    onSubmit(data);
  };

  const getAutoComplete = (field) => {
    if (field.type === "password") return "current-password";
    if (field.name.toLowerCase().includes("correo") || field.name.toLowerCase().includes("email")) return "username";
    if (field.type === "date") return "bday";
    return "on";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl p-6">
        <h2 className="text-2xl font-semibold mb-4 text-gray-800">
          {isEditing ? `Editar ${title}` : `Registrar ${title}`}
        </h2>

        <form onSubmit={handleSubmit(handleFormSubmit)}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {fields.map((field) => (
              <div key={field.name} className="flex flex-col">
                {field.label && (
                  <label className="mb-1 text-gray-700 font-medium">{field.label}</label>
                )}

                {field.type === "select" ? (
                  <Controller
                    name={field.name}
                    control={control}
                    rules={field.rules}
                    render={({ field: controllerField }) => (
                      <select
                        {...controllerField}
                        className="border rounded-lg px-3 py-2"
                        onChange={(e) => {
                          controllerField.onChange(e); // mantiene RHF funcionando
                          if (field.onChange) field.onChange({ ...defaultValues, [field.name]: e.target.value }); // envía cambio a Personal.jsx
                        }}
                      >
                        <option value="">Seleccione...</option>
                        {field.options?.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                ) : field.type === "textarea" ? (
                  <Controller
                    name={field.name}
                    control={control}
                    rules={field.rules}
                    render={({ field: controllerField }) => (
                      <div className="relative">
                        {field.icon && (
                          <span className="absolute left-3 top-3 text-gray-400">{field.icon}</span>
                        )}
                        <textarea
                          {...controllerField}
                          placeholder={field.placeholder}
                          maxLength={field.rules?.maxLength?.value || 500}
                          rows={5}
                          className={`border rounded-lg px-3 py-2 w-full resize-none pl-10 ${
                            errors[field.name] ? "border-red-500" : "border-gray-300"
                          }`}
                          autoComplete={getAutoComplete(field)}
                        />
                        <p className="text-gray-400 text-xs text-right mt-1">
                          {controllerField.value?.length || 0}/{field.rules?.maxLength?.value || 500}
                        </p>
                      </div>
                    )}
                  />
                ) : (
                  <Controller
                    name={field.name}
                    control={control}
                    rules={field.rules}
                    render={({ field: controllerField }) => (
                      <Input
                        {...controllerField}
                        type={field.type || "text"}
                        placeholder={field.placeholder}
                        icon={field.icon}
                        error={errors[field.name]?.message}
                        autoComplete={getAutoComplete(field)}
                      />
                    )}
                  />
                )}

                {errors[field.name] && (
                  <p className="text-red-500 text-sm mt-1">{errors[field.name]?.message}</p>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-4">
            <Button type="button" onClick={onCancel} className="bg-gray-400 hover:bg-gray-500">
              Cancelar
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
              {isEditing ? "Actualizar" : "Registrar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
