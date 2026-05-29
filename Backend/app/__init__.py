from flask import Flask
from flask_cors import CORS
from flask_mail import Mail  # 🔹 NUEVO
from .utils.database import db
from dotenv import load_dotenv
import os
import traceback


mail = Mail()  # 🔹 NUEVO

def create_app():
    load_dotenv()
    app = Flask(__name__)

    app.config["DEBUG"] = True
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "dev_secret")
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    # ============================
    # 🔹 Configurar Flask-Mail
    # ============================
    app.config.update({
        "MAIL_SERVER": "smtp.gmail.com",
        "MAIL_PORT": 587,
        "MAIL_USE_TLS": True,
        "MAIL_USERNAME": os.getenv("MAIL_USERNAME"),  # tu correo
        "MAIL_PASSWORD": os.getenv("MAIL_PASSWORD"),  # contraseña de app (no la normal)
        "MAIL_DEFAULT_SENDER": os.getenv("MAIL_USERNAME")
    })
    mail.init_app(app)  # 🔹 Inicializar Flask-Mail

    # ============================
    # 🔹 Inicializar base de datos
    # ============================
    db.init_app(app)

    # ============================
    # 🔹 Configurar CORS global
    # ============================
    CORS(app, supports_credentials=True, origins=["http://localhost:5173"])

    @app.after_request
    def add_cors_headers(response):
        response.headers["Access-Control-Allow-Origin"] = "http://localhost:5173"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization"
        response.headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,DELETE,OPTIONS"
        return response

    @app.route("/api/<path:path>", methods=["OPTIONS"])
    def options_handler(path):
        response = app.make_default_options_response()
        response.headers["Access-Control-Allow-Origin"] = "http://localhost:5173"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization"
        response.headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,DELETE,OPTIONS"
        return response

    # ============================
    # 🔹 Registrar Blueprints
    # ============================
    from .routes.usuarios import usuarios_bp
    from .routes.roles import roles_bp
    from .routes.opciones import opciones_bp
    from .routes.menu import menu_bp
    from .routes.cita_routes import citas_bp
    from .routes.pacientes import pacientes_bp
    from .routes.doctores import doctores_bp
    from .routes.especialidades import especialidades_bp
    from .routes.servicios import servicios_bp
    from .routes.recuperacion import recuperacion_bp
    from .routes.recuperar import recuperar_bp

    app.register_blueprint(usuarios_bp)
    app.register_blueprint(roles_bp)
    app.register_blueprint(opciones_bp)
    app.register_blueprint(menu_bp)
    app.register_blueprint(citas_bp)
    app.register_blueprint(pacientes_bp, url_prefix="/api/pacientes")
    app.register_blueprint(doctores_bp)
    app.register_blueprint(especialidades_bp)
    app.register_blueprint(servicios_bp, url_prefix="/api/servicios")
    app.register_blueprint(recuperacion_bp)
    app.register_blueprint(recuperar_bp)

    # ============================
    # 🔹 Crear tablas y datos iniciales
    # ============================
    with app.app_context():
        from .models.usuario import Usuario
        from .models.rol import Rol
        from .models.usuario_rol import UsuarioRol
        from .models.opcionmenu import OpcionMenu
        from .models.perfil_menu import PerfilMenu
        from .models.cita import Cita
        from .models.paciente import Paciente
        from .models.doctor import Doctor
        from .models.especialidad import Especialidad
        from .models.servicio import Servicio

        db.create_all()

        if not Rol.query.first():
            roles_defecto = [
                Rol(nombre_perfil="ADMIN", descripcion="Administrador general del sistema", estado_registro="ACTIVO"),
                Rol(nombre_perfil="RECEPCIONISTA", descripcion="Gestión de citas y pacientes", estado_registro="ACTIVO"),
                Rol(nombre_perfil="PACIENTE", descripcion="Usuario con acceso a su información médica", estado_registro="ACTIVO"),
                Rol(nombre_perfil="DOCTOR", descripcion="Profesional de la salud encargado de atender citas", estado_registro="ACTIVO")
            ]
            db.session.add_all(roles_defecto)
            db.session.commit()
            print("Roles por defecto creados correctamente")

    # ============================
    # 🔹 Manejador global de errores
    # ============================
    @app.errorhandler(Exception)
    def handle_exception(e):
        print("\n========== ERROR DETECTADO ==========")
        traceback.print_exc()
        print("=====================================\n")
        return {"error": str(e)}, 500
    
    from .cron.recordatorios_cron import iniciar_cron_recordatorios
    iniciar_cron_recordatorios(app)

    return app
