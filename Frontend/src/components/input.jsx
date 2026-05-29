import { FaExclamationCircle } from "react-icons/fa";

export default function Input({
  name,
  placeholder,
  type = "text",
  icon,
  error,
  autoComplete = "on",
  value,
  onChange,
  onBlur,
  disabled = false,
}) {
  return (
    <div className="relative w-full">
      <div
        className={`flex items-center border rounded-md px-3 py-2 transition-all duration-200
          ${error ? "border-red-500" : "border-gray-300"}
          ${disabled ? "bg-gray-100 cursor-not-allowed" : "focus-within:ring-2 focus-within:ring-blue-500"}
        `}
      >
        {icon && <span className="mr-2 text-gray-500">{icon}</span>}

        <input
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          className={`w-full outline-none bg-transparent ${
            disabled ? "text-gray-500" : "text-black"
          }`}
        />

        {error && <FaExclamationCircle className="ml-2 text-red-500" />}
      </div>

      {error?.message && (
        <p className="text-red-500 text-sm mt-1">{error.message}</p>
      )}
    </div>
  );
}
