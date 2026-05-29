from itsdangerous import URLSafeTimedSerializer
from flask import current_app

def generar_token(email):
    serializer = URLSafeTimedSerializer(current_app.config['SECRET_KEY'])
    return serializer.dumps(email, salt='recuperar-password')

def validar_token(token, tiempo_expiracion=3600):
    serializer = URLSafeTimedSerializer(current_app.config['SECRET_KEY'])
    try:
        email = serializer.loads(
            token,
            salt='recuperar-password',
            max_age=tiempo_expiracion
        )
        return email
    except:
        return None
