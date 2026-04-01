from app import db
from datetime import datetime


class Project(db.Model):
    """
    Modelo de projeto com contexto de negócio.
    Usado pela IA para entender a importância e relevância das atividades.
    """
    __tablename__ = 'projects'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(255), db.ForeignKey('users.id'), nullable=False)
    
    # Informações básicas
    name = db.Column(db.String(255), nullable=False)
    code = db.Column(db.String(50), nullable=True)  # Código interno do projeto
    description = db.Column(db.Text, nullable=True)
    
    # Contexto de negócio (crítico para a IA)
    business_context = db.Column(db.Text, nullable=False)
    importance_level = db.Column(db.String(20), nullable=False, default='medium')  # critical, high, medium, low
    
    # Metadados do projeto
    status = db.Column(db.String(50), nullable=False, default='active')  # active, completed, paused, cancelled
    start_date = db.Column(db.Date, nullable=True)
    end_date = db.Column(db.Date, nullable=True)
    
    # Tags para facilitar busca e categorização
    tags = db.Column(db.JSON, nullable=False, default=list)
    
    # Stakeholders/Áreas impactadas
    stakeholders = db.Column(db.JSON, nullable=False, default=list)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relacionamentos
    user = db.relationship('User', backref=db.backref('projects', lazy='dynamic', cascade='all, delete-orphan'))
    
    def __repr__(self):
        return f'<Project {self.name} ({self.importance_level})>'
    
    def to_dict(self, include_context=False):
        data = {
            'id': self.id,
            'user_id': self.user_id,
            'name': self.name,
            'code': self.code,
            'description': self.description,
            'importance_level': self.importance_level,
            'status': self.status,
            'start_date': self.start_date.isoformat() if self.start_date else None,
            'end_date': self.end_date.isoformat() if self.end_date else None,
            'tags': self.tags,
            'stakeholders': self.stakeholders,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }
        
        if include_context:
            data['business_context'] = self.business_context
        
        return data
    
    @property
    def is_active(self):
        return self.status == 'active'
    
    @property
    def importance_score(self):
        """Retorna score numérico para ordenação por importância"""
        scores = {
            'critical': 4,
            'high': 3,
            'medium': 2,
            'low': 1
        }
        return scores.get(self.importance_level, 2)
