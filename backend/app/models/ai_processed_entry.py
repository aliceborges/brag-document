from app import db
from datetime import datetime


class AIProcessedEntry(db.Model):
    """
    Modelo de entrada processada por IA - base para processamento incremental.
    Cada entrada do usuário é processada uma única vez e o resultado é armazenado aqui.
    """
    __tablename__ = 'ai_processed_entries'
    
    id = db.Column(db.Integer, primary_key=True)
    entry_id = db.Column(db.Integer, db.ForeignKey('daily_entries.id'), nullable=False, unique=True)
    
    # Classificação da IA
    classification = db.Column(db.JSON, nullable=False, default={})
    # Dados estruturados extraídos
    extracted_data = db.Column(db.JSON, nullable=False, default={})
    # Resumo gerado pela IA
    summary = db.Column(db.Text, nullable=True)
    # Projetos relacionados identificados pela IA
    related_projects = db.Column(db.JSON, nullable=False, default=list)
    
    processed_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<AIProcessedEntry entry_id={self.entry_id}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'entry_id': self.entry_id,
            'classification': self.classification,
            'extracted_data': self.extracted_data,
            'summary': self.summary,
            'related_projects': self.related_projects,
            'processed_at': self.processed_at.isoformat() if self.processed_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    @property
    def activity_type(self):
        """Retorna o tipo de atividade classificado"""
        return self.classification.get('type', 'unknown')
    
    @property
    def impact_level(self):
        """Retorna o nível de impacto classificado"""
        return self.classification.get('impact', 'unknown')
