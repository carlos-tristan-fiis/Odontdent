from app import db

class Cita(db.Model):
    __tablename__ = "cita"

    id_cita = db.Column(db.Integer, primary_key=True)
    
    # Relaciones correctas
    id_paciente = db.Column(db.Integer, db.ForeignKey("paciente.id_paciente"), nullable=False)
    id_doctor = db.Column(db.Integer, db.ForeignKey("doctor.id_doctor"), nullable=False)
    id_servicio = db.Column(db.Integer, db.ForeignKey("servicio.id_servicio"), nullable=False)

    fecha_cita = db.Column(db.Date, nullable=False)
    hora_cita = db.Column(db.Time, nullable=False)
    estado = db.Column(db.String(20), default="PROGRAMADA")
    observaciones = db.Column(db.Text)
    fecha_registro = db.Column(db.DateTime, default=db.func.current_timestamp())
    usuario_registro = db.Column(db.Integer, db.ForeignKey("usuario.id_usuario"))

    # Relaciones ORM
    paciente = db.relationship("Paciente", backref=db.backref("citas", lazy=True))
    doctor = db.relationship("Doctor", backref=db.backref("citas", lazy=True))
    servicio = db.relationship("Servicio", backref=db.backref("citas", lazy=True))
    usuario = db.relationship("Usuario", backref=db.backref("citas_registradas", lazy=True))

    def to_dict(self):
        return {
            # IDs necesarios para frontend
            "id_cita": self.id_cita,
            "id_paciente": self.id_paciente,
            "id_doctor": self.id_doctor,
            "id_servicio": self.id_servicio,

            # Datos descriptivos
            "paciente": getattr(self.paciente.usuario, "nombre", None) if self.paciente else None,
            "doctor": getattr(self.doctor.usuario, "nombre", None) if self.doctor else None,
            "servicio": getattr(self.servicio, "nombre_servicio", None) if self.servicio else None,

            # Fechas y hora
            "fecha_cita": self.fecha_cita.strftime("%Y-%m-%d") if self.fecha_cita else None,
            "hora_cita": self.hora_cita.strftime("%H:%M:%S") if self.hora_cita else None,

            # Estado
            "estado": self.estado,
            "observaciones": self.observaciones,

            # Metadatos
            "fecha_registro": self.fecha_registro.strftime("%Y-%m-%d %H:%M:%S") if self.fecha_registro else None,
            "usuario_registro": getattr(self.usuario, "nombre", None) if self.usuario else None
        }