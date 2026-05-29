from flask import Blueprint, request
from flask_mail import Message
from ..models.usuario import Usuario
from ..utils.database import db
from .. import mail
import random, time

recuperar_bp = Blueprint("recuperar_bp", __name__)

# Almacenamiento temporal de códigos (correo → {codigo, expiracion})
codigos_reset = {}
EXPIRACION_MINUTOS = 5


def generar_codigo():
    return str(random.randint(100000, 999999))


# ================================================
# 1. ENVIAR CÓDIGO DE RECUPERACIÓN
# ================================================
@recuperar_bp.route("/api/auth/recuperar", methods=["POST"])
def enviar_codigo():
    data = request.get_json()
    correo = data.get("correo")

    usuario = Usuario.query.filter_by(correo=correo).first()
    if not usuario:
        return {"msg": "Correo no registrado"}, 404

    codigo = generar_codigo()
    expiracion = time.time() + 60 * EXPIRACION_MINUTOS

    # Guardar código en memoria temporal
    codigos_reset[correo] = {
        "codigo": codigo,
        "expira": expiracion
    }

    # Enviar correo
    try:
        msg = Message(
            subject="Código para restablecer contraseña",
            recipients=[correo],
            body=f"Tu código para restablecer tu contraseña es: {codigo}\n\nVálido por {EXPIRACION_MINUTOS} minutos."
        )
        mail.send(msg)
    except Exception as e:
        return {"msg": f"Error enviando correo: {str(e)}"}, 500

    return {"msg": "Código enviado correctamente"}


# ================================================
# 2. VERIFICAR CÓDIGO
# ================================================
@recuperar_bp.route("/api/auth/verificar-codigo", methods=["POST"])
def verificar_codigo():
    data = request.get_json()
    correo = data.get("correo")
    codigo = data.get("codigo")

    registro = codigos_reset.get(correo)

    if not registro:
        return {"msg": "No existe solicitud de recuperación"}, 400

    if time.time() > registro["expira"]:
        return {"msg": "El código ha expirado"}, 400

    if codigo != registro["codigo"]:
        return {"msg": "Código incorrecto"}, 401

    return {"msg": "Código válido"}


# ================================================
# 3. RESTABLECER CONTRASEÑA
# ================================================
@recuperar_bp.route("/api/auth/restablecer", methods=["POST"])
def restablecer_password():
    data = request.get_json()
    correo = data.get("correo")
    password = data.get("password")

    registro = codigos_reset.get(correo)
    if not registro:
        return {"msg": "Solicitud inválida"}, 400

    usuario = Usuario.query.filter_by(correo=correo).first()
    if not usuario:
        return {"msg": "Usuario no encontrado"}, 404

    # ACTUALIZAR CONTRASEÑA — CORREGIDO
    usuario.set_password(password)
    db.session.commit()

    # BORRAR CÓDIGO UNA VEZ USADO
    if correo in codigos_reset:
        del codigos_reset[correo]

    return {"msg": "Contraseña restablecida correctamente"}
