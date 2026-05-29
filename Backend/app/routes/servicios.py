from flask import Blueprint, request, jsonify
from app.utils.database import db
from app.models.servicio import Servicio

servicios_bp = Blueprint("servicios_bp", __name__, url_prefix="/api/servicios")

# =========================================================
# Listar servicios (opcionalmente por estado)
# =========================================================
@servicios_bp.route("/", methods=["GET"])
def listar_servicios():
    try:
        estado = request.args.get("estado")  # ACTIVO / INACTIVO
        query = Servicio.query
        if estado:
            query = query.filter_by(estado=estado)
        servicios = query.order_by(Servicio.id_servicio.asc()).all()
        data = [s.to_dict() for s in servicios]
        return jsonify(data), 200
    except Exception as e:
        return jsonify({"error": f"Error al listar servicios: {str(e)}"}), 500

# =========================================================
# Crear servicio
# =========================================================
@servicios_bp.route("/", methods=["POST"])
def crear_servicio():
    try:
        data = request.get_json()
        nombre = data.get("nombre_servicio")
        if not nombre:
            return jsonify({"error": "El campo 'nombre_servicio' es obligatorio"}), 400

        if Servicio.query.filter_by(nombre_servicio=nombre).first():
            return jsonify({"error": f"El servicio '{nombre}' ya existe"}), 400

        nuevo = Servicio(
            nombre_servicio=nombre,
            descripcion_servicio=data.get("descripcion_servicio"),
            precio=data.get("precio", 0),
            estado="ACTIVO"
        )
        db.session.add(nuevo)
        db.session.commit()

        return jsonify({"msg": "Servicio registrado correctamente", "servicio": nuevo.to_dict()}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Error al crear servicio: {str(e)}"}), 500

# =========================================================
# Actualizar servicio
# =========================================================
@servicios_bp.route("/<int:id_servicio>", methods=["PUT"])
def actualizar_servicio(id_servicio):
    try:
        data = request.get_json()
        servicio = Servicio.query.get(id_servicio)
        if not servicio:
            return jsonify({"error": "Servicio no encontrado"}), 404

        servicio.nombre_servicio = data.get("nombre_servicio", servicio.nombre_servicio)
        servicio.descripcion_servicio = data.get("descripcion_servicio", servicio.descripcion_servicio)
        servicio.precio = data.get("precio", servicio.precio)

        db.session.commit()
        return jsonify({"msg": "Servicio actualizado correctamente", "servicio": servicio.to_dict()}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Error al actualizar servicio: {str(e)}"}), 500

# =========================================================
# Desactivar servicio (borrado lógico)
# =========================================================
@servicios_bp.route("/<int:id_servicio>", methods=["DELETE"])
def desactivar_servicio(id_servicio):
    try:
        servicio = Servicio.query.get(id_servicio)
        if not servicio:
            return jsonify({"error": "Servicio no encontrado"}), 404

        servicio.estado = "INACTIVO"
        db.session.commit()
        return jsonify({"msg": f"Servicio '{servicio.nombre_servicio}' desactivado correctamente"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Error al desactivar servicio: {str(e)}"}), 500

# =========================================================
# Reactivar servicio
# =========================================================
@servicios_bp.route("/<int:id_servicio>/activar", methods=["PUT"])
def reactivar_servicio(id_servicio):
    try:
        servicio = Servicio.query.get(id_servicio)
        if not servicio:
            return jsonify({"error": "Servicio no encontrado"}), 404

        servicio.estado = "ACTIVO"
        db.session.commit()
        return jsonify({"msg": f"Servicio '{servicio.nombre_servicio}' reactivado correctamente"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Error al reactivar servicio: {str(e)}"}), 500

# =========================================================
# Eliminar servicio permanentemente
# =========================================================
@servicios_bp.route("/<int:id_servicio>/delete", methods=["DELETE"])
def eliminar_servicio_permanente(id_servicio):
    try:
        servicio = Servicio.query.get(id_servicio)
        if not servicio:
            return jsonify({"error": "Servicio no encontrado"}), 404

        db.session.delete(servicio)
        db.session.commit()
        return jsonify({"msg": f"Servicio '{servicio.nombre_servicio}' eliminado permanentemente"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Error al eliminar servicio permanentemente: {str(e)}"}), 500
