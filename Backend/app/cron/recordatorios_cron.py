from datetime import datetime
from threading import Thread
import time
from flask_mail import Message
from app import mail
from app.models.cita import Cita
from app.models.paciente import Paciente
from app.models.usuario import Usuario

recordatorios_enviados = {
    "24h": set(),
    "2h": set()
}

def enviar_correo(destinatario, asunto, mensaje_html):
    msg = Message(asunto, recipients=[destinatario])
    msg.html = mensaje_html
    mail.send(msg)


def cron_recordatorios(app):
    # ✅ Ahora SIEMPRE tenemos una app válida
    with app.app_context():

        while True:

            ahora = datetime.now()
            citas = Cita.query.filter_by(estado="PROGRAMADA").all()

            for cita in citas:
                fecha_cita = datetime.combine(cita.fecha_cita, cita.hora_cita)
                diff = fecha_cita - ahora
                horas = diff.total_seconds() / 3600

                paciente = Paciente.query.get(cita.id_paciente)
                usuario = Usuario.query.get(paciente.id_usuario)

                if not usuario or not usuario.correo:
                    continue

                correo = usuario.correo

                # 🔔 24 horas
                if 23 < horas <= 24 and cita.id_cita not in recordatorios_enviados["24h"]:
                    enviar_correo(correo,
                                  "Recordatorio de cita",
                                  f"<h2>Su cita es mañana a las {cita.hora_cita}</h2>")
                    recordatorios_enviados["24h"].add(cita.id_cita)
                    print(f"📧 Enviado recordatorio 24h → cita {cita.id_cita}")

                # 🔔 2 horas
                if 1 < horas <= 2 and cita.id_cita not in recordatorios_enviados["2h"]:
                    enviar_correo(correo,
                                  "Recordatorio de cita",
                                  f"<h2>Su cita es en 2 horas ({cita.hora_cita})</h2>")
                    recordatorios_enviados["2h"].add(cita.id_cita)
                    print(f"📧 Enviado recordatorio 2h → cita {cita.id_cita}")

            time.sleep(600)  # 10 min


def iniciar_cron_recordatorios(app):
    hilo = Thread(target=cron_recordatorios, args=(app,))
    hilo.daemon = True
    hilo.start()
