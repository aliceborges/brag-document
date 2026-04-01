from app import db
from datetime import datetime


class User(db.Model):
    """Modelo de usuário - ID vem do Clerk (não gerado internamente)"""
    __tablename__ = 'users'
    
    id = db.Column(db.String(255), primary_key=True)  # Clerk user ID
    email = db.Column(db.String(255), nullable=False, unique=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relacionamentos
    periods = db.relationship('Period', backref='user', lazy='dynamic', cascade='all, delete-orphan')
    entries = db.relationship('DailyEntry', backref='user', lazy='dynamic', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<User {self.email}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'email': self.email,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
