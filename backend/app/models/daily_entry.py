from app import db
from datetime import datetime


class DailyEntry(db.Model):
    """Modelo de entrada diária de atividades"""
    __tablename__ = 'daily_entries'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(255), db.ForeignKey('users.id'), nullable=False)
    period_id = db.Column(db.Integer, db.ForeignKey('periods.id'), nullable=False)
    date = db.Column(db.Date, nullable=False)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relacionamentos
    ai_processed = db.relationship('AIProcessedEntry', backref='entry', uselist=False, cascade='all, delete-orphan')
    
    __table_args__ = (
        db.UniqueConstraint('user_id', 'date', name='unique_user_date_entry'),
    )
    
    def __repr__(self):
        return f'<DailyEntry {self.date} - {self.content[:50]}...>'
    
    def to_dict(self, include_ai=False):
        data = {
            'id': self.id,
            'user_id': self.user_id,
            'period_id': self.period_id,
            'date': self.date.isoformat() if self.date else None,
            'content': self.content,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'is_processed': self.ai_processed is not None
        }
        
        if include_ai and self.ai_processed:
            data['ai_processed'] = self.ai_processed.to_dict()
        
        return data
