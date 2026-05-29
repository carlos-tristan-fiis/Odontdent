from ..utils.database import db
from datetime import datetime

class PerfilMenu(db.Model):
    __tablename__ = "perfil_menu"

    # Clave primaria compuesta
    id_rol = db.Column(db.Integer, db.ForeignKey("rol.id_rol"), primary_key=True)
    id_opcion_menu = db.Column(db.Integer, db.ForeignKey("opcionmenu.id_opcion_menu"), primary_key=True)

    estado_registro = db.Column(db.String(20), default="ACTIVO", nullable=False)
    # Relaciones
    rol = db.relationship("Rol", back_populates="perfiles")
    opcion = db.relationship("OpcionMenu", back_populates="perfiles")

    def __repr__(self):
        return (
            f"<PerfilMenu rol_id={self.id_rol}, opcion_id={self.id_opcion_menu},estado={self.estado_registro}>"
        )



