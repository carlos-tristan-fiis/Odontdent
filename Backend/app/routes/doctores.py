from flask import Blueprint, request, jsonify
from app.utils.database import db
from app.models.doctor import Doctor
from app.models.usuario import Usuario
from app.models.especialidad import Especialidad
from app.models.usuario_rol import UsuarioRol
from app.models.cita import Cita
from datetime import time, datetime, timedelta

doctores_bp = Blueprint("doctores_bp", __name__, url_prefix="/api/doctores")

# Obtener todos los doctores
@doctores_bp.route("/", methods=["GET"])
def get_doctores():
    try:
        doctores = Doctor.query.join(Usuario).join(Especialidad).all()
        return jsonify([d.to_dict() for d in doctores]), 200
    except Exception as e:
        print("Error al obtener doctores:", e)
        return jsonify({"error": str(e)}), 500

# Obtener un doctor específico
@doctores_bp.route("/<int:id_doctor>", methods=["GET"])
def get_doctor(id_doctor):
    try:
        doctor = Doctor.query.get(id_doctor)
        if not doctor:
            return jsonify({"error": "Doctor no encontrado"}), 404
        return jsonify(doctor.to_dict()), 200
    except Exception as e:
        print("Error al obtener doctor:", e)
        return jsonify({"error": str(e)}), 500

# Registrar nuevo doctor
@doctores_bp.route("/", methods=["POST"])
def create_doctor():
    try:
        data = request.get_json()
        nuevo_doctor = Doctor(
            id_usuario=data["id_usuario"],
            id_especialidad=data["id_especialidad"],
            estado_disponibilidad=data.get("estado_disponibilidad", "DISPONIBLE"),
            horario_inicio=time.fromisoformat(data["horario_inicio"]) if data.get("horario_inicio") else None,
            horario_fin=time.fromisoformat(data["horario_fin"]) if data.get("horario_fin") else None,
        )
        db.session.add(nuevo_doctor)
        db.session.commit()

        # Asignar rol DOCTOR (id_rol = 3)
        rol_doctor = UsuarioRol(id_usuario=data["id_usuario"], id_rol=3)
        db.session.add(rol_doctor)
        db.session.commit()

        return jsonify({"msg": "Doctor registrado correctamente"}), 201
    except Exception as e:
        db.session.rollback()
        print("Error al registrar doctor:", e)
        return jsonify({"error": str(e)}), 500

# Actualizar doctor
@doctores_bp.route("/<int:id_doctor>", methods=["PUT"])
def update_doctor(id_doctor):
    try:
        data = request.get_json()
        doctor = Doctor.query.get(id_doctor)
        if not doctor:
            return jsonify({"error": "Doctor no encontrado"}), 404

        doctor.id_especialidad = data.get("id_especialidad", doctor.id_especialidad)
        doctor.estado_disponibilidad = data.get("estado_disponibilidad", doctor.estado_disponibilidad)
        doctor.horario_inicio = time.fromisoformat(data["horario_inicio"]) if data.get("horario_inicio") else doctor.horario_inicio
        doctor.horario_fin = time.fromisoformat(data["horario_fin"]) if data.get("horario_fin") else doctor.horario_fin

        db.session.commit()
        return jsonify({"msg": "Datos del doctor actualizados correctamente"}), 200
    except Exception as e:
        db.session.rollback()
        print("Error al actualizar doctor:", e)
        return jsonify({"error": str(e)}), 500

# Eliminar doctor
@doctores_bp.route("/<int:id_doctor>", methods=["DELETE"])
def delete_doctor(id_doctor):
    try:
        doctor = Doctor.query.get(id_doctor)
        if not doctor:
            return jsonify({"error": "Doctor no encontrado"}), 404

        db.session.delete(doctor)
        db.session.commit()
        return jsonify({"msg": "Doctor eliminado correctamente"}), 200
    except Exception as e:
        db.session.rollback()
        print("Error al eliminar doctor:", e)
        return jsonify({"error": str(e)}), 500

# Obtener disponibilidad del doctor
@doctores_bp.route("/<int:id_doctor>/disponibilidad", methods=["GET"])
def obtener_disponibilidad(id_doctor):
    try:
        doctor = Doctor.query.get(id_doctor)
        if not doctor:
            return jsonify({"error": "Doctor no encontrado"}), 404

        if not doctor.horario_inicio or not doctor.horario_fin:
            return jsonify({"error": "El doctor no tiene horario configurado"}), 400

        fechas = []
        for i in range(5):
            fecha_actual = datetime.now().date() + timedelta(days=i)
            horarios = []

            inicio = datetime.combine(fecha_actual, doctor.horario_inicio)
            fin = datetime.combine(fecha_actual, doctor.horario_fin)
            actual = inicio

            while actual < fin:
                hora_str = actual.strftime("%H:%M")

                cita_existente = Cita.query.filter_by(
                    id_doctor=id_doctor,
                    fecha_cita=fecha_actual,
                    hora_cita=actual.time()
                ).first()

                if not cita_existente:
                    horarios.append(hora_str)

                actual += timedelta(minutes=30)

            fechas.append({
                "fecha": fecha_actual.strftime("%Y-%m-%d"),
                "horarios": horarios
            })

        return jsonify({"fechas": fechas}), 200
    except Exception as e:
        print("Error en disponibilidad:", e)
        return jsonify({"error": str(e)}), 500
