from app import db
from datetime import datetime


class Period(db.Model):
    """Modelo de período de acompanhamento (ex: abril/2026 - abril/2027)"""
    __tablename__ = 'periods'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(255), db.ForeignKey('users.id'), nullable=False)
    name = db.Column(db.String(255), nullable=False)
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relacionamentos
    entries = db.relationship('DailyEntry', backref='period', lazy='dynamic', cascade='all, delete-orphan')
    ai_analyses = db.relationship('AIAnalysis', backref='period', lazy='dynamic', cascade='all, delete-orphan')
    metrics_snapshots = db.relationship('MetricsSnapshot', backref='period', lazy='dynamic', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Period {self.name} ({self.start_date} - {self.end_date})>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'name': self.name,
            'start_date': self.start_date.isoformat() if self.start_date else None,
            'end_date': self.end_date.isoformat() if self.end_date else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'entry_count': self.entries.count()
        }
