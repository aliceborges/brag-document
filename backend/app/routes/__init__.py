from flask import Flask

from .auth import auth_bp
from .periods import periods_bp
from .entries import entries_bp
from .ai import ai_bp
from .metrics import metrics_bp
from .analysis import analysis_bp
from .projects import projects_bp


def register_blueprints(app: Flask):
    """Registra todos os blueprints na aplicação"""
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(periods_bp, url_prefix='/api/periods')
    app.register_blueprint(entries_bp, url_prefix='/api/entries')
    app.register_blueprint(ai_bp, url_prefix='/api/ai')
    app.register_blueprint(metrics_bp, url_prefix='/api/metrics')
    app.register_blueprint(analysis_bp, url_prefix='/api/analysis')
    app.register_blueprint(projects_bp, url_prefix='/api/projects')
