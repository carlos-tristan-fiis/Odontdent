from flask import Blueprint, request, jsonify
from app.utils.database import db
from app.models.usuario import Usuario
from app.models.usuario_rol import UsuarioRol
from datetime import datetime
from app.models.paciente import Paciente
from werkzeug.security import generate_password_hash, check_password_hash

pacientes_bp = Blueprint("pacientes_bp", __name__, url_prefix="/api/pacientes")

# ============================================================
# ✅ Obtener todos los pacientes (solo los con rol Paciente)
# ============================================================
@pacientes_bp.route("/", methods=["GET"])
def get_pacientes():
    try:
        pacientes = (
            db.session.query(Usuario, UsuarioRol)
            .join(UsuarioRol, Usuario.id_usuario == UsuarioRol.id_usuario)
            .join(Paciente, Usuario.id_usuario == Paciente.id_usuario)
            .filter(UsuarioRol.id_rol == 2)  # 2 = Paciente
            .filter(Usuario.estado_registro == "ACTIVO")
            .all()
        )

        data = []
        for usuario, _ in pacientes:
            paciente = usuario.paciente  # relación del modelo
            data.append({
                "id_paciente": paciente.id_paciente,
                "nombre": usuario.nombre,
                "correo": usuario.correo,
                "alergias": paciente.alergias,
                "observaciones_medicas": paciente.observaciones_medicas,
                "fecha_registro": paciente.fecha_registro.strftime("%Y-%m-%d") if paciente.fecha_registro else None
            })

        return jsonify(data), 200

    except Exception as e:
        db.session.rollback()
        print("❌ Error en get_pacientes:", e)
        return jsonify({"error": str(e)}), 500


# ============================================================
# ✅ Crear nuevo paciente (solo datos básicos)
# ============================================================
@pacientes_bp.route("/", methods=["POST"])
def create_paciente():
    try:
        data = request.get_json()

        # Validaciones
        if Usuario.query.filter_by(dni=data.get("dni")).first():
            return jsonify({"error": "El DNI ya está registrado"}), 400
        if Usuario.query.filter_by(correo=data.get("correo")).first():
            return jsonify({"error": "El correo ya está registrado"}), 400

        nuevo_paciente = Usuario(
            dni=data.get("dni"),
            nombre=data.get("nombre"),
            apellido_paterno=data.get("apellido_paterno"),
            apellido_materno=data.get("apellido_materno"),
            fecha_nacimiento=datetime.strptime(data.get("fecha_nacimiento"), "%Y-%m-%d") if data.get("fecha_nacimiento") else None,
            correo=data.get("correo"),
            telefono=data.get("telefono"),
            contraseña=data.get("contraseña"),
            fecha_creacion=datetime.now(),
            estado_registro="ACTIVO",
        )

        db.session.add(nuevo_paciente)
        db.session.flush()  # obtener ID del usuario

        # rol paciente
        rol_paciente = UsuarioRol(id_usuario=nuevo_paciente.id_usuario, id_rol=2)
        db.session.add(rol_paciente)
        db.session.commit()

        return jsonify({
            "msg": "Paciente registrado correctamente",
            "paciente": {
                "id_usuario": nuevo_paciente.id_usuario,
                "nombre": nuevo_paciente.nombre,
                "correo": nuevo_paciente.correo
            }
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


# ============================================================
# ✅ Actualizar paciente
# ============================================================
@pacientes_bp.route("/<int:id_paciente>", methods=["PUT"])
def update_paciente(id_paciente):
    try:
        data = request.get_json()
        paciente = Usuario.query.get(id_paciente)

        if not paciente:
            return jsonify({"error": "Paciente no encontrado"}), 404

        paciente.dni = data.get("dni", paciente.dni)
        paciente.nombre = data.get("nombre", paciente.nombre)
        paciente.apellido_paterno = data.get("apellido_paterno", paciente.apellido_paterno)
        paciente.apellido_materno = data.get("apellido_materno", paciente.apellido_materno)
        paciente.fecha_nacimiento = (
            datetime.strptime(data.get("fecha_nacimiento"), "%Y-%m-%d")
            if data.get("fecha_nacimiento")
            else paciente.fecha_nacimiento
        )
        paciente.correo = data.get("correo", paciente.correo)
        paciente.telefono = data.get("telefono", paciente.telefono)

        # Hashear contraseña si se envía
        if "contraseña" in data and data["contraseña"]:
            paciente.contraseña = generate_password_hash(data["contraseña"])

        db.session.commit()

        return jsonify({
            "msg": "Datos del paciente actualizados correctamente",
            "paciente": {
                "id_usuario": paciente.id_usuario,
                "nombre": paciente.nombre,
                "correo": paciente.correo
            }
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


# ============================================================
# ✅ Desactivar paciente (borrado lógico)
# ============================================================
@pacientes_bp.route("/<int:id_paciente>", methods=["DELETE"])
def delete_paciente(id_paciente):
    try:
        paciente = Usuario.query.get(id_paciente)

        if not paciente:
            return jsonify({"error": "Paciente no encontrado"}), 404

        paciente.estado_registro = "INACTIVO"
        db.session.commit()

        return jsonify({"msg": "Paciente desactivado correctamente"}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


# ============================================================
# ✅ Obtener paciente por ID
# ============================================================
@pacientes_bp.route("/<int:id_paciente>", methods=["GET"])
def get_paciente_by_id(id_paciente):
    try:
        paciente = (
            db.session.query(Usuario)
            .join(UsuarioRol, Usuario.id_usuario == UsuarioRol.id_usuario)
            .filter(Usuario.id_usuario == id_paciente, UsuarioRol.id_rol == 2)
            .first()
        )

        if not paciente:
            return jsonify({"error": "Paciente no encontrado"}), 404

        data = {
            "id_usuario": paciente.id_usuario,
            "dni": paciente.dni,
            "nombre": paciente.nombre,
            "apellido_paterno": paciente.apellido_paterno,
            "apellido_materno": paciente.apellido_materno,
            "fecha_nacimiento": paciente.fecha_nacimiento.strftime("%Y-%m-%d") if paciente.fecha_nacimiento else None,
            "correo": paciente.correo,
            "telefono": paciente.telefono,
        }

        return jsonify(data), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@pacientes_bp.route("/correo/<string:correo>", methods=["GET"])
def get_paciente_por_correo(correo):
    try:
        usuario = (
            db.session.query(Usuario)
            .join(UsuarioRol, Usuario.id_usuario == UsuarioRol.id_usuario)
            .filter(Usuario.correo == correo)
            .filter(UsuarioRol.id_rol == 2)  # Rol Paciente
            .first()
        )

        if not usuario:
            return jsonify({
                "existe": False,
                "msg": "Paciente no encontrado"
            }), 200  # <<< CORRECTO

        paciente = usuario.paciente

        return jsonify({
            "existe": True,
            "id_usuario": usuario.id_usuario,
            "id_paciente": paciente.id_paciente if paciente else None,
            "dni": usuario.dni,
            "nombre": usuario.nombre,
            "apellido_paterno": usuario.apellido_paterno,
            "apellido_materno": usuario.apellido_materno,
            "fecha_nacimiento": usuario.fecha_nacimiento.strftime("%Y-%m-%d") if usuario.fecha_nacimiento else None,
            "correo": usuario.correo,
            "telefono": usuario.telefono
        }), 200

    except Exception as e:
        db.session.rollback()
        print("❌ Error en get_paciente_por_correo:", e)
        return jsonify({"error": str(e)}), 500

