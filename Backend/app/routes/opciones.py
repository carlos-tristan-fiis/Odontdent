from flask import Blueprint, request, jsonify
from ..models.opcionmenu import OpcionMenu
from ..utils.database import db

opciones_bp = Blueprint("opciones", __name__, url_prefix="/api/opciones")

# =========================================================
# Listar opciones (activos / inactivos)
# =========================================================
@opciones_bp.route("/", methods=["GET"])
def listar_opciones():
    try:
        estado = request.args.get("estado")  # opcional: ACTIVO / INACTIVO
        query = OpcionMenu.query
        if estado:
            query = query.filter_by(estado_registro=estado)

        opciones = query.order_by(OpcionMenu.id_opcion_menu.asc()).all()

        data = [
            {
                "id_opcion_menu": o.id_opcion_menu,
                "nombre": o.nombre,
                "url_menu": o.url_menu,
                "descripcion": o.descripcion,
                "estado_registro": o.estado_registro,
            }
            for o in opciones
        ]

        return jsonify(data), 200

    except Exception as e:
        print(f"Error al listar opciones: {e}")
        return jsonify({"error": f"Error al listar opciones: {str(e)}"}), 500

# =========================================================
# Crear opción
# =========================================================
@opciones_bp.route("/", methods=["POST"])
def crear_opcion():
    data = request.get_json()
    nombre = data.get("nombre")
    if not nombre:
        return jsonify({"error": "El campo 'nombre' es obligatorio"}), 400

    try:
        opcion_existente = OpcionMenu.query.filter_by(nombre=nombre).first()
        if opcion_existente:
            return jsonify({"error": f"La opción '{nombre}' ya existe"}), 400

        nueva_opcion = OpcionMenu(
            nombre=nombre,
            url_menu=data.get("url_menu"),
            descripcion=data.get("descripcion"),
            estado_registro="ACTIVO",
        )

        db.session.add(nueva_opcion)
        db.session.commit()

        return jsonify({
            "msg": "Opción registrada correctamente",
            "opcion": {
                "id_opcion_menu": nueva_opcion.id_opcion_menu,
                "nombre": nueva_opcion.nombre,
                "url_menu": nueva_opcion.url_menu,
                "descripcion": nueva_opcion.descripcion,
                "estado_registro": nueva_opcion.estado_registro,
            }
        }), 201

    except Exception as e:
        db.session.rollback()
        print(f"Error al crear opción: {e}")
        return jsonify({"error": f"Error al crear opción: {str(e)}"}), 500

# =========================================================
# Actualizar opción
# =========================================================
@opciones_bp.route("/<int:id_opcion_menu>", methods=["PUT"])
def actualizar_opcion(id_opcion_menu):
    data = request.get_json()
    opcion = OpcionMenu.query.get(id_opcion_menu)
    if not opcion:
        return jsonify({"error": "Opción no encontrada"}), 404

    try:
        opcion.nombre = data.get("nombre", opcion.nombre)
        opcion.url_menu = data.get("url_menu", opcion.url_menu)
        opcion.descripcion = data.get("descripcion", opcion.descripcion)
        opcion.estado_registro = data.get("estado_registro", opcion.estado_registro)

        db.session.commit()
        return jsonify({"msg": "Opción actualizada correctamente"}), 200

    except Exception as e:
        db.session.rollback()
        print(f"Error al actualizar opción: {e}")
        return jsonify({"error": f"Error al actualizar opción: {str(e)}"}), 500

# =========================================================
# Desactivar opción (borrado lógico)
# =========================================================
@opciones_bp.route("/<int:id_opcion_menu>", methods=["DELETE"])
def desactivar_opcion(id_opcion_menu):
    opcion = OpcionMenu.query.get(id_opcion_menu)
    if not opcion:
        return jsonify({"error": "Opción no encontrada"}), 404

    try:
        opcion.estado_registro = "INACTIVO"
        db.session.commit()
        return jsonify({"msg": f"Opción '{opcion.nombre}' desactivada correctamente"}), 200

    except Exception as e:
        db.session.rollback()
        print(f"Error al desactivar opción: {e}")
        return jsonify({"error": f"Error al desactivar opción: {str(e)}"}), 500

# =========================================================
# Reactivar opción
# =========================================================
@opciones_bp.route("/<int:id_opcion_menu>/activar", methods=["PUT"])
def activar_opcion(id_opcion_menu):
    opcion = OpcionMenu.query.get(id_opcion_menu)
    if not opcion:
        return jsonify({"error": "Opción no encontrada"}), 404

    try:
        opcion.estado_registro = "ACTIVO"
        db.session.commit()
        return jsonify({"msg": f"Opción '{opcion.nombre}' activada correctamente"}), 200

    except Exception as e:
        db.session.rollback()
        print(f"Error al activar opción: {e}")
        return jsonify({"error": f"Error al activar opción: {str(e)}"}), 500

# =========================================================
# 🧹 Eliminar opción permanentemente
# =========================================================
@opciones_bp.route("/<int:id_opcion_menu>/delete", methods=["DELETE"])
def eliminar_opcion_permanente(id_opcion_menu):
    opcion = OpcionMenu.query.get(id_opcion_menu)
    if not opcion:
        return jsonify({"error": "Opción no encontrada"}), 404

    try:
        db.session.delete(opcion)
        db.session.commit()
        return jsonify({"msg": f"Opción '{opcion.nombre}' eliminada permanentemente"}), 200

    except Exception as e:
        db.session.rollback()
        print(f"Error al eliminar opción permanentemente: {e}")
        return jsonify({"error": f"Error al eliminar opción permanentemente: {str(e)}"}), 500
