from app import db
from datetime import datetime


class MetricsSnapshot(db.Model):
    """
    Modelo de snapshot de métricas - cache para evitar recálculo pesado.
    Armazena métricas agregadas em um ponto específico no tempo.
    """
    __tablename__ = 'metrics_snapshots'
    
    id = db.Column(db.Integer, primary_key=True)
    period_id = db.Column(db.Integer, db.ForeignKey('periods.id'), nullable=False)
    
    # Data de referência das métricas
    reference_date = db.Column(db.Date, nullable=False)
    
    # Dados das métricas em JSON
    data = db.Column(db.JSON, nullable=False, default={})
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    __table_args__ = (
        db.UniqueConstraint('period_id', 'reference_date', name='unique_period_metrics_date'),
    )
    
    def __repr__(self):
        return f'<MetricsSnapshot period={self.period_id} date={self.reference_date}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'period_id': self.period_id,
            'reference_date': self.reference_date.isoformat() if self.reference_date else None,
            'data': self.data,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    @property
    def total_entries(self):
        return self.data.get('total_entries', 0)
    
    @property
    def activities_by_type(self):
        return self.data.get('activities_by_type', {})
    
    @property
    def activities_by_impact(self):
        return self.data.get('activities_by_impact', {})
