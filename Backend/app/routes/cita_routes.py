from flask_mail import Message
from flask import Blueprint, request, jsonify
from app import db
from app import mail
from app.models.cita import Cita
from app.models.paciente import Paciente
from datetime import datetime, timedelta

citas_bp = Blueprint('citas_bp', __name__, url_prefix="/api/citas")

# ============================================
# TÍTULO: Obtener todos los horarios libres alternativos de un doctor
# ============================================
def obtener_horarios_alternativos(id_doctor, fecha_cita):
    from app.models.doctor import Doctor
    doctor = Doctor.query.get(id_doctor)
    if not doctor:
        return []

    horarios_disponibles = []
    hora = doctor.horario_inicio
    while hora < doctor.horario_fin:
        cita_existente = Cita.query.filter_by(
            id_doctor=id_doctor,
            fecha_cita=fecha_cita,
            hora_cita=hora
        ).first()
        if not cita_existente:
            horarios_disponibles.append(hora.strftime("%H:%M"))
        hora = (datetime.combine(datetime.today(), hora) + timedelta(minutes=30)).time()

    return horarios_disponibles

# ============================================
# TÍTULO: Obtener todas las citas
# ============================================
@citas_bp.route('/', methods=['GET'])
def get_citas():
    try:
        citas = Cita.query.all()
        return jsonify([c.to_dict() for c in citas]), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ============================================
# TÍTULO: Crear nueva cita
# ============================================
@citas_bp.route("/", methods=["POST"])
def crear_cita():
    try:
        data = request.get_json() or {}

        id_usuario = data.get("id_usuario")
        paciente = Paciente.query.filter_by(id_usuario=id_usuario).first()
        if not paciente:
            return jsonify({"error": "No se encontró el paciente asociado al usuario."}), 400

        fecha_cita_str = data.get("fecha_cita", "")
        hora_cita_str = data.get("hora_cita", "")
        if not fecha_cita_str or not hora_cita_str:
            return jsonify({"error": "Fecha u hora no proporcionada"}), 400

        fecha_cita = datetime.strptime(fecha_cita_str, "%Y-%m-%d").date()
        if len(hora_cita_str.split(":")) == 2:
            hora_cita_str += ":00"
        hora_cita = datetime.strptime(hora_cita_str, "%H:%M:%S").time()

        cita_existente = Cita.query.filter_by(
            id_doctor=data.get("id_doctor"),
            fecha_cita=fecha_cita,
            hora_cita=hora_cita
        ).first()

        if cita_existente:
            horarios_alternativos = obtener_horarios_alternativos(data.get("id_doctor"), fecha_cita)
            return jsonify({
                "error": "Horario no disponible",
                "alternativas": horarios_alternativos
            }), 400

        nueva_cita = Cita(
            id_paciente=paciente.id_paciente,
            id_doctor=data.get("id_doctor"),
            id_servicio=data.get("id_servicio"),
            fecha_cita=fecha_cita,
            hora_cita=hora_cita,
            estado=data.get("estado", "PENDIENTE"),
            observaciones=data.get("observaciones", ""),
            usuario_registro=id_usuario
        )

        db.session.add(nueva_cita)
        db.session.commit()

        return jsonify({
            "mensaje": "Cita creada correctamente",
            "cita": nueva_cita.to_dict()
        }), 201

    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ============================================
# TÍTULO: Actualizar cita (fecha, hora, estado, observaciones)
# ============================================
@citas_bp.route('/<int:id_cita>', methods=['PUT'])
def actualizar_cita(id_cita):
    try:
        cita = Cita.query.get(id_cita)
        if not cita:
            return jsonify({"error": "Cita no encontrada"}), 404

        data = request.get_json() or {}

        nueva_fecha_str = data.get('fecha_cita')
        nueva_hora_str = data.get('hora_cita')

        # ------------------------------
        # 🔍 1. Validar fecha/hora nueva
        # ------------------------------
        if nueva_fecha_str or nueva_hora_str:

            # Fecha
            if nueva_fecha_str:
                try:
                    nueva_fecha = datetime.strptime(nueva_fecha_str, "%Y-%m-%d").date()
                except:
                    return jsonify({"error": "Formato de fecha inválido"}), 400
            else:
                nueva_fecha = cita.fecha_cita

            # Hora
            if nueva_hora_str:
                if len(nueva_hora_str.split(":")) == 2:
                    nueva_hora_str += ":00"
                try:
                    nueva_hora = datetime.strptime(nueva_hora_str, "%H:%M:%S").time()
                except:
                    return jsonify({"error": "Formato de hora inválido"}), 400
            else:
                nueva_hora = cita.hora_cita

            # ------------------------------
            # ❌ Validación: NO permitir editar a fecha pasada
            # ------------------------------
            nueva_fecha_hora = datetime.combine(nueva_fecha, nueva_hora)

            if nueva_fecha_hora < datetime.now():
                return jsonify({
                    "error": "No se puede modificar una cita a una fecha u hora pasada"
                }), 400

            # ------------------------------
            # 🔍 2. Validar que no haya conflicto
            # ------------------------------
            conflicto = Cita.query.filter_by(
                id_doctor=cita.id_doctor,
                fecha_cita=nueva_fecha,
                hora_cita=nueva_hora
            ).first()

            if conflicto and conflicto.id_cita != cita.id_cita:
                alternativas = obtener_horarios_alternativos(cita.id_doctor, nueva_fecha)
                return jsonify({
                    "error": "Horario no disponible",
                    "alternativas": alternativas
                }), 400

            # ------------------------------
            # 🔄 3. Actualizar datos
            # ------------------------------
            cita.fecha_cita = nueva_fecha
            cita.hora_cita = nueva_hora
            cita.observaciones = data.get('observaciones', cita.observaciones)
            db.session.commit()

            # ------------------------------
            # ✉ 4. Notificar al paciente
            # ------------------------------
            paciente = Paciente.query.get(cita.id_paciente)
            correo_paciente = paciente.usuario.correo

            msg_paciente = Message(
                subject="Actualización de su cita",
                recipients=[correo_paciente],
                sender="no-reply@valla.com",
                html=f"""
                <h3>Su cita ha sido modificada</h3>
                <p><b>Nueva fecha:</b> {nueva_fecha}</p>
                <p><b>Nueva hora:</b> {nueva_hora.strftime("%H:%M")}</p>
                """
            )
            mail.send(msg_paciente)

            # ------------------------------
            # ✉ 5. Notificar al doctor
            # ------------------------------
            msg_doctor = Message(
                subject="Cita Actualizada",
                recipients=["doctor@valla.com"],  # Puedes reemplazarlo
                sender="no-reply@valla.com",
                html=f"""
                <h3>La cita #{cita.id_cita} ha sido modificada</h3>
                <p><b>Paciente:</b> {paciente.usuario.nombre}</p>
                <p><b>Nueva fecha:</b> {nueva_fecha}</p>
                <p><b>Nueva hora:</b> {nueva_hora.strftime("%H:%M")}</p>
                """
            )
            mail.send(msg_doctor)

            return jsonify({
                "mensaje": "Cita actualizada y notificada correctamente",
                "cita": cita.to_dict()
            }), 200

        # Si NO cambia fecha/hora (solo estado u observaciones)
        cita.estado = data.get('estado', cita.estado)
        cita.observaciones = data.get('observaciones', cita.observaciones)
        db.session.commit()

        return jsonify({"mensaje": "Cita actualizada correctamente", "cita": cita.to_dict()}), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


# ============================================
# TÍTULO: Obtener citas por paciente
# ============================================
@citas_bp.route('/paciente/<int:id_paciente>', methods=['GET'])
def citas_por_paciente(id_paciente):
    try:
        citas = Cita.query.filter_by(id_paciente=id_paciente).all()
        return jsonify([c.to_dict() for c in citas]), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ============================================
# TÍTULO: Obtener citas por doctor
# ============================================
@citas_bp.route('/doctor/<int:id_doctor>', methods=['GET'])
def citas_por_doctor(id_doctor):
    try:
        citas = Cita.query.filter_by(id_doctor=id_doctor).all()
        return jsonify([c.to_dict() for c in citas]), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ============================================
# TÍTULO: Obtener disponibilidad de un doctor
# ============================================
@citas_bp.route('/disponibilidad/<int:id_doctor>', methods=['GET'])
def obtener_disponibilidad_doctor(id_doctor):
    try:
        from app.models.doctor import Doctor
        doctor = Doctor.query.get(id_doctor)
        if not doctor:
            return jsonify({"error": "Doctor no encontrado"}), 404

        fechas_disponibles = []
        hoy = datetime.now().date()

        for i in range(5):
            fecha_actual = hoy + timedelta(days=i)
            horarios_dia = []
            hora = doctor.horario_inicio
            while hora < doctor.horario_fin:
                cita_existente = Cita.query.filter_by(
                    id_doctor=id_doctor,
                    fecha_cita=fecha_actual,
                    hora_cita=hora
                ).first()
                if not cita_existente:
                    horarios_dia.append(hora.strftime("%H:%M"))
                hora = (datetime.combine(datetime.today(), hora) + timedelta(minutes=30)).time()
            fechas_disponibles.append({
                "fecha": fecha_actual.strftime("%Y-%m-%d"),
                "horarios": horarios_dia
            })

        return jsonify({"fechas": fechas_disponibles}), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ============================================
# TÍTULO: Opciones CORS (preflight)
# ============================================
@citas_bp.route('', methods=['OPTIONS'])
@citas_bp.route('/<path:any>', methods=['OPTIONS'])
def opciones_cors(any=None):
    response = jsonify({"message": "Preflight OK"})
    response.headers["Access-Control-Allow-Origin"] = "http://localhost:5173"
    response.headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,DELETE,OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization"
    response.headers["Access-Control-Allow-Credentials"] = "true"
    return response

# ============================================
# TÍTULO: Confirmar cita
# ============================================
@citas_bp.route("/<int:id_cita>/confirmar", methods=["PUT"])
def confirmar_cita(id_cita):
    try:
        cita = Cita.query.get(id_cita)
        if not cita:
            return jsonify({"error": "Cita no encontrada"}), 404

        # Actualizar estado
        cita.estado = "CONFIRMADA"
        db.session.commit()

        # Obtener correo del paciente
        paciente = Paciente.query.get(cita.id_paciente)
        correo = paciente.usuario.correo

        # Datos del correo
        nombre_paciente = paciente.usuario.nombre
        doctor = cita.doctor.usuario.nombre if cita.doctor else "No asignado"
        servicio = cita.servicio.nombre_servicio if cita.servicio else "No especificado"

        emailSent = True
        try:
            msg = Message(
                subject="✔ Tu cita ha sido confirmada",
                sender="odontdent51@gmail.com",
                recipients=[correo],
                html=f"""
                <div style='font-family: Arial, sans-serif; padding: 20px; background: #f7f7f7;'>
                  <div style='max-width: 500px; margin: auto; background: white; padding: 25px; border-radius: 10px; border-left: 6px solid #4CAF50;'>
                    
                    <h2 style='color: #4CAF50;'>✔ Cita Confirmada</h2>

                    <p>Hola <b>{nombre_paciente}</b>,</p>

                    <p>Tu cita ha sido <b>confirmada correctamente</b> ✅</p>

                    <p><b>🩺 Doctor:</b> {doctor}</p>
                    <p><b>💼 Servicio:</b> {servicio}</p>
                    <p><b>📅 Fecha:</b> {cita.fecha_cita}</p>
                    <p><b>⏰ Hora:</b> {cita.hora_cita}</p>

                    <p style='margin-top: 20px;'>Por favor, llega 10 minutos antes de tu hora programada.</p>

                    <p>Gracias por confiar en nuestro servicio.</p>
                  </div>
                </div>
                """
            )
            mail.send(msg)
        except Exception as e:
            print("ERROR enviando correo:", e)
            emailSent = False

        return jsonify({
            "mensaje": "Cita confirmada correctamente",
            "emailSent": emailSent,
            "cita": cita.to_dict()
        }), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ============================================
# TÍTULO: Rechazar cita
# ============================================
@citas_bp.route("/<int:id_cita>/rechazar", methods=["PUT"])
def rechazar_cita(id_cita):
    try:
        data = request.get_json()
        motivo = data.get("observacion", "Sin motivo especificado")

        cita = Cita.query.get(id_cita)
        if not cita:
            return jsonify({"error": "Cita no encontrada"}), 404

        # Actualizar estado
        cita.estado = "RECHAZADA"
        cita.observaciones = motivo
        db.session.commit()

        # Datos del paciente
        paciente = Paciente.query.get(cita.id_paciente)
        correo = paciente.usuario.correo
        nombre_paciente = paciente.usuario.nombre

        emailSent = True
        try:
            msg = Message(
                subject="❌ Tu cita ha sido rechazada",
                sender="odontdent51@gmail.com",
                recipients=[correo],
                html=f"""
                <div style='font-family: Arial, sans-serif; padding: 20px; background: #f7f7f7;'>
                  <div style='max-width: 500px; margin: auto; background: white; padding: 25px; border-radius: 10px; border-left: 6px solid #E53935;'>
                    
                    <h2 style='color: #E53935;'>❌ Cita Rechazada</h2>

                    <p>Hola <b>{nombre_paciente}</b>,</p>

                    <p>Lamentamos informarte que tu cita ha sido <b>rechazada</b>.</p>

                    <p><b>Motivo:</b> {motivo}</p>

                    <p style='margin-top: 20px;'>
                      Puedes solicitar una nueva cita cuando lo desees.<br>
                      Estamos para ayudarte.
                    </p>

                  </div>
                </div>
                """
            )
            mail.send(msg)
        except Exception as e:
            print("ERROR enviando correo:", e)
            emailSent = False

        return jsonify({
            "mensaje": "Cita rechazada",
            "emailSent": emailSent
        }), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500



# ============================================
# TÍTULO: Modificar cita (estado + observaciones)
# ============================================
@citas_bp.route("/<int:id_cita>/modificar", methods=["PUT"])
def modificar_cita(id_cita):
    try:
        data = request.get_json() or {}
        observacion = data.get("observacion", "")

        cita = Cita.query.get(id_cita)
        if not cita:
            return jsonify({"error": "Cita no encontrada"}), 404

        cita.estado = "MODIFICADA"
        cita.observaciones = observacion
        db.session.commit()
        return jsonify({"mensaje": "Cita modificada"}), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ============================================
# TÍTULO: Test correo
# ============================================
@citas_bp.route("/test-mail", methods=["GET"])
def test_mail():
    try:
        msg = Message(
            subject="Correo de prueba Flask-Mail",
            sender="odontdent51@gmail.com",
            recipients=["tu_correo@gmail.com"],
            body="Hola, este es un correo de prueba enviado desde Flask-Mail."
        )
        mail.send(msg)
        return jsonify({"mensaje": "Correo enviado correctamente"}), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500
    
@citas_bp.route('/registrar-confirmada', methods=['POST'])
def registrar_cita_confirmada():
    data = request.json

    id_paciente = data.get("id_paciente")
    id_servicio = data.get("id_servicio")
    id_doctor = data.get("id_doctor")
    fecha = data.get("fecha_cita")
    hora = data.get("hora_cita")
    observaciones = data.get("observaciones", "")
    estado = data.get("estado", "CONFIRMADA")

    # 🔥 Valor por defecto para evitar error NOT NULL
    usuario_registro = data.get("usuario_registro", "recepcionista")

    paciente = Paciente.query.get(id_paciente)
    if not paciente:
        return jsonify({"error": "Paciente no encontrado"}), 404

    nueva_cita = Cita(
        id_paciente=id_paciente,
        id_servicio=id_servicio,
        id_doctor=id_doctor,
        fecha_cita=fecha,
        hora_cita=hora,
        observaciones=observaciones,
        estado=estado,
        usuario_registro=usuario_registro  # 👈 CLAVE PARA QUE NO ROMPA
    )

    db.session.add(nueva_cita)
    db.session.commit()

    return jsonify({"message": "Cita confirmada registrada correctamente"}), 201

@citas_bp.route('/<int:id_cita>/editar', methods=['PUT'])
def editar_cita(id_cita):
    try:
        data = request.json

        nueva_fecha = data.get("fecha_cita")
        nueva_hora = data.get("hora_cita")
        observacion = data.get("observacion", "Sin observación")

        cita = Cita.query.get(id_cita)
        if not cita:
            return jsonify({"error": "Cita no encontrada"}), 404

        # ============================
        # Evitar modificar citas pasadas
        # ============================
        from datetime import datetime

        fecha_completa = datetime.strptime(
            f"{cita.fecha_cita} {cita.hora_cita}",
            "%Y-%m-%d %H:%M:%S"
        )

        if fecha_completa < datetime.now():
            return jsonify({"error": "No se pueden modificar citas pasadas"}), 400

        # ============================
        # Aplicar cambios
        # ============================
        cita.fecha_cita = nueva_fecha
        cita.hora_cita = nueva_hora
        cita.observacion = observacion

        db.session.commit()

        # ============================
        # Enviar correo al paciente
        # ============================
        paciente = Paciente.query.get(cita.id_paciente)
        correo = paciente.usuario.correo
        nombre_paciente = paciente.usuario.nombre


        doctor = cita.doctor.usuario.nombre if cita.doctor else "No asignado"
        servicio = cita.servicio.nombre_servicio if cita.servicio else "No especificado"

        emailSent = True
        try:
            msg = Message(
                subject="✏ Tu cita ha sido modificada",
                sender="odontdent51@gmail.com",
                recipients=[correo],
                html=f"""
                <div style='font-family: Arial, sans-serif; padding: 20px; background: #f7f7f7;'>
                  <div style='max-width: 500px; margin: auto; background: white; padding: 25px; border-radius: 10px; border-left: 6px solid #FFB300;'>
                    
                    <h2 style='color: #FFB300;'>✏ Cita Modificada</h2>

                    <p>Hola <b>{nombre_paciente}</b>,</p>

                    <p>Tu cita ha sido <b>modificada</b>. Aquí tienes los nuevos detalles:</p>

                    <p><b>🩺 Doctor:</b> {doctor}</p>
                    <p><b>💼 Servicio:</b> {servicio}</p>
                    <p><b>📅 Nueva Fecha:</b> {nueva_fecha}</p>
                    <p><b>⏰ Nueva Hora:</b> {nueva_hora}</p>

                    <p><b>Observación:</b> {observacion}</p>

                    <p style='margin-top: 20px;'>
                      Por favor, toma en cuenta este nuevo horario.<br>
                      Gracias por confiar en nuestro servicio.
                    </p>
                  </div>
                </div>
                """
            )
            mail.send(msg)
        except Exception as e:
            print("Error enviando correo:", e)
            emailSent = False

        return jsonify({
            "mensaje": "Cita modificada correctamente",
            "emailSent": emailSent
        }), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ============================
# Cancelar cita
# ============================
@citas_bp.route("/<int:id_cita>/cancelar", methods=["PUT"])
def cancelar_cita(id_cita):
    try:
        data = request.get_json() or {}
        motivo = data.get("motivo", "Sin motivo especificado")
        usuario = data.get("usuario", "recepcionista")  # opcional: quien cancela

        cita = Cita.query.get(id_cita)
        if not cita:
            return jsonify({"error": "Cita no encontrada"}), 404

        if cita.estado == "CANCELADA":
            return jsonify({"mensaje": "La cita ya está cancelada", "emailSent": False}), 200

        # Actualizar estado + registro de cancelacion
        cita.estado = "CANCELADA"
        cita.fecha_cancelacion = datetime.now()
        cita.motivo_cancelacion = motivo
        # opcional: cita.usuario_cancelacion = usuario
        db.session.commit()

        # Enviar correo al paciente
        paciente = Paciente.query.get(cita.id_paciente)
        correo = paciente.usuario.correo
        nombre_paciente = paciente.usuario.nombre

        emailSent = True
        try:
            msg = Message(
                subject="❌ Su cita ha sido cancelada",
                sender="odontdent51@gmail.com",
                recipients=[correo],
                html=f"""
                <div style='font-family: Arial, sans-serif; padding:20px; background:#f7f7f7;'>
                  <div style='max-width:600px;margin:auto;background:#fff;padding:20px;border-radius:8px;border-left:6px solid #E53935;'>
                    <h2 style='color:#E53935;'>❌ Cita Cancelada</h2>
                    <p>Hola <b>{nombre_paciente}</b>,</p>
                    <p>Tu cita programada ha sido <b>cancelada</b>.</p>
                    <p><b>Doctor:</b> {cita.doctor.usuario.nombre if cita.doctor else "No asignado"}</p>
                    <p><b>Servicio:</b> {cita.servicio.nombre_servicio if cita.servicio else "No especificado"}</p>
                    <p><b>Fecha original:</b> {cita.fecha_cita}</p>
                    <p><b>Hora original:</b> {cita.hora_cita}</p>
                    <p><b>Motivo:</b> {motivo}</p>
                    <p style='margin-top:12px;'>Si deseas reprogramar, comunícate con nosotros.</p>
                  </div>
                </div>
                """
            )
            mail.send(msg)
        except Exception as e:
            print("Error enviando correo de cancelación:", e)
            emailSent = False

        return jsonify({
            "mensaje": "Cita cancelada correctamente",
            "emailSent": emailSent,
            "cita": cita.to_dict()
        }), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"error": str(e)}), 500
