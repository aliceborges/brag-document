"""
Entry point da aplicação Flask.
"""

from app import create_app, db
from app.models import (
    User, Period, DailyEntry, 
    AIProcessedEntry, AIAnalysis, MetricsSnapshot
)

app = create_app()

# Contexto para shell
@app.shell_context_processor
def make_shell_context():
    return {
        'db': db,
        'User': User,
        'Period': Period,
        'DailyEntry': DailyEntry,
        'AIProcessedEntry': AIProcessedEntry,
        'AIAnalysis': AIAnalysis,
        'MetricsSnapshot': MetricsSnapshot
    }


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
