from app.utils.database import db

class Doctor(db.Model):
    __tablename__ = "doctor"

    id_doctor = db.Column(db.Integer, primary_key=True)
    id_usuario = db.Column(db.Integer, db.ForeignKey("usuario.id_usuario"), nullable=False)
    id_especialidad = db.Column(db.Integer, db.ForeignKey("especialidad.id_especialidad"), nullable=False)
    estado_disponibilidad = db.Column(db.String(20), default="DISPONIBLE")
    horario_inicio = db.Column(db.Time)
    horario_fin = db.Column(db.Time)

    usuario = db.relationship("Usuario", backref=db.backref("doctor", uselist=False))
    especialidad = db.relationship("Especialidad", backref=db.backref("doctores", lazy=True))

    def to_dict(self):
        return {
            "id_doctor": self.id_doctor,
            "id_usuario": self.id_usuario, 
            "nombre": getattr(self.usuario, "nombre", None),
            "especialidad": getattr(self.especialidad, "nombre_especialidad", None),
            "estado_disponibilidad": self.estado_disponibilidad
        }
