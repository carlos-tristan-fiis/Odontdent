from app.utils.database import db

class Especialidad(db.Model):
    __tablename__ = "especialidad"

    id_especialidad = db.Column(db.Integer, primary_key=True)
    nombre_especialidad = db.Column(db.String(100), nullable=False)
    descripcion_especialidad = db.Column(db.Text)
    estado_registro = db.Column(db.String(20), default="ACTIVO")

    def to_dict(self):
        return {
            "id_especialidad": self.id_especialidad,
            "nombre_especialidad": self.nombre_especialidad,
            "descripcion_especialidad": self.descripcion_especialidad,
            "estado_registro": self.estado_registro
        }
