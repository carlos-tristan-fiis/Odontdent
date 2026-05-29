from app import db
from datetime import datetime

class Paciente(db.Model):
    __tablename__ = "paciente"

    id_paciente = db.Column(db.Integer, primary_key=True)
    id_usuario = db.Column(db.Integer, db.ForeignKey("usuario.id_usuario"), nullable=False)
    alergias = db.Column(db.Text)
    observaciones_medicas = db.Column(db.Text)
    fecha_registro = db.Column(db.DateTime, default=db.func.current_timestamp())

    usuario = db.relationship("Usuario", backref=db.backref("paciente", uselist=False))

    def to_dict(self):
        return {
            "id_paciente": self.id_paciente,
            "nombre": getattr(self.usuario, "nombre", None),
            "correo": getattr(self.usuario, "correo", None),
            "alergias": self.alergias,
            "observaciones_medicas": self.observaciones_medicas,
            "fecha_registro": self.fecha_registro.strftime("%Y-%m-%d") if self.fecha_registro else None
        }
