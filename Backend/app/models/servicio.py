from app.utils.database import db

class Servicio(db.Model):
    __tablename__ = "servicio"

    id_servicio = db.Column(db.Integer, primary_key=True)
    nombre_servicio = db.Column(db.String(100), nullable=False)
    descripcion_servicio = db.Column(db.String(255))
    precio = db.Column(db.Numeric(10, 2), nullable=False)
    estado = db.Column(db.String(10), default="ACTIVO")

    def to_dict(self):
        return {
            "id_servicio": self.id_servicio,
            "nombre_servicio": self.nombre_servicio,
            "descripcion_servicio": self.descripcion_servicio,
            "precio": float(self.precio),
            "estado": self.estado
        }