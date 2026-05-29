import RegistrarPacienteMini from "./RegistrarPacienteMini";

export default function RegistrarPaciente() {
  
  // Esta función recibe el paciente registrado
  const handlePacienteRegistrado = (paciente) => {
    console.log("Paciente registrado:", paciente);
    alert("Paciente registrado correctamente");
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <RegistrarPacienteMini onPacienteRegistrado={handlePacienteRegistrado} />
    </div>
  );
}
