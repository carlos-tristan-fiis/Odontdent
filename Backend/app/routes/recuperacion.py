from flask import Blueprint, request, render_template, redirect, url_for, flash
from app.utils.tokens import generar_token, validar_token
from app.models.usuario import Usuario
from werkzeug.security import generate_password_hash
from app import db, mail
from flask_mail import Message

recuperacion_bp = Blueprint('recuperacion_bp', __name__)


# 📌 Enviar correo con enlace
def enviar_correo_reset(email, reset_url):
    msg = Message(
        subject="Restablecer contraseña",
        recipients=[email],
        body=f"Haz clic aquí para cambiar tu contraseña: {reset_url}"
    )
    mail.send(msg)


# ===========================
# 1️⃣ Ruta: formulario para ingresar correo
# ===========================
@recuperacion_bp.route('/api/auth/forgot-password', methods=['POST'])
def forgot_password():
    data = request.json
    email = data.get("email")

    user = Usuario.query.filter_by(correo=email).first()

    if user:
        token = generar_token(email)
        reset_url = url_for('recuperacion_bp.reset_password', token=token, _external=True)
        enviar_correo_reset(email, reset_url)

    return {"message": "Si el correo existe, se ha enviado un enlace"}, 200


# ===========================
# 2️⃣ Ruta: restablecer contraseña
# ===========================
@recuperacion_bp.route('/reset-password/<token>', methods=['GET', 'POST'])
def reset_password(token):
    email = validar_token(token)

    if not email:
        return "El enlace expiró o es inválido."

    if request.method == "POST":
        data = request.json
        nueva = data.get("password")

        user = Usuario.query.filter_by(correo=email).first()
        user.password = generate_password_hash(nueva)
        db.session.commit()

        return {"message": "Contraseña actualizada"}, 200

    return {"email": email}
