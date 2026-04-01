from app import db
from datetime import datetime


class AIAnalysis(db.Model):
    """
    Modelo de análise gerada pela IA.
    Pode ser: daily (diária), monthly (mensal), final (relatório completo), ou custom (relatório personalizado).
    """
    __tablename__ = 'ai_analyses'
    
    id = db.Column(db.Integer, primary_key=True)
    period_id = db.Column(db.Integer, db.ForeignKey('periods.id'), nullable=False)
    
    # Tipo de análise: daily, monthly, final, custom
    type = db.Column(db.String(50), nullable=False)
    
    # Data de referência (para daily/monthly/custom)
    reference_date = db.Column(db.Date, nullable=True)
    
    # Resumo textual gerado pela IA
    summary = db.Column(db.Text, nullable=True)
    
    # Dados estruturados da análise
    structured_data = db.Column(db.JSON, nullable=False, default={})
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Nota: Removida constraint única para permitir múltiplos relatórios customizados
    
    def __repr__(self):
        return f'<AIAnalysis {self.type} period={self.period_id}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'period_id': self.period_id,
            'type': self.type,
            'reference_date': self.reference_date.isoformat() if self.reference_date else None,
            'summary': self.summary,
            'structured_data': self.structured_data,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
