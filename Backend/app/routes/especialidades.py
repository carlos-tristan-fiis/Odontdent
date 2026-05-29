from flask import Blueprint, request, jsonify
from app.utils.database import db
from app.models.especialidad import Especialidad

especialidades_bp = Blueprint("especialidades_bp", __name__, url_prefix="/api/especialidades")

# ✅ Obtener todas las especialidades
@especialidades_bp.route("/", methods=["GET"])
def get_especialidades():
    try:
        especialidades = Especialidad.query.filter_by(estado_registro="ACTIVO").all()
        return jsonify([e.to_dict() for e in especialidades]), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ✅ Crear nueva especialidad
@especialidades_bp.route("/", methods=["POST"])
def create_especialidad():
    try:
        data = request.get_json()
        nueva_especialidad = Especialidad(
            nombre_especialidad=data["nombre_especialidad"],
            descripcion_especialidad=data.get("descripcion_especialidad"),
            estado_registro="ACTIVO"
        )
        db.session.add(nueva_especialidad)
        db.session.commit()
        return jsonify({"msg": "Especialidad registrada correctamente"}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


# ✅ Actualizar especialidad
@especialidades_bp.route("/<int:id_especialidad>", methods=["PUT"])
def update_especialidad(id_especialidad):
    try:
        data = request.get_json()
        especialidad = Especialidad.query.get(id_especialidad)
        if not especialidad:
            return jsonify({"error": "Especialidad no encontrada"}), 404

        especialidad.nombre_especialidad = data.get("nombre_especialidad", especialidad.nombre_especialidad)
        especialidad.descripcion_especialidad = data.get("descripcion_especialidad", especialidad.descripcion_especialidad)

        db.session.commit()
        return jsonify({"msg": "Especialidad actualizada correctamente"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


# ✅ Desactivar especialidad
@especialidades_bp.route("/<int:id_especialidad>", methods=["DELETE"])
def delete_especialidad(id_especialidad):
    try:
        especialidad = Especialidad.query.get(id_especialidad)
        if not especialidad:
            return jsonify({"error": "Especialidad no encontrada"}), 404

        especialidad.estado_registro = "INACTIVO"
        db.session.commit()
        return jsonify({"msg": "Especialidad desactivada correctamente"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500
