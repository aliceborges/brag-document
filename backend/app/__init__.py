"""
Factory da aplicação Flask.
"""

from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

# Carregar variáveis de ambiente do .env antes de tudo
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# Inicializar extensões
db = SQLAlchemy()
cors = CORS()
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["1000 per hour", "100 per minute"]
)


def create_app(config_class=None):
    """
    Factory da aplicação Flask.
    
    Args:
        config_class: Classe de configuração (opcional)
        
    Returns:
        Aplicação Flask configurada
    """
    app = Flask(__name__)
    
    # Carregar configuração
    if config_class is None:
        from config import get_config
        config_class = get_config()
    
    app.config.from_object(config_class)
    
    # Inicializar extensões
    db.init_app(app)
    cors.init_app(app, origins=app.config.get('CORS_ORIGINS', ['*']))
    
    if app.config.get('RATELIMIT_ENABLED', True):
        limiter.init_app(app)
    
    # Registrar handlers de erro
    from app.utils.errors import register_error_handlers
    register_error_handlers(app)
    
    # Registrar blueprints
    from app.routes import register_blueprints
    register_blueprints(app)
    
    # Criar tabelas do banco
    with app.app_context():
        db.create_all()
    
    # Inicializar scheduler (se habilitado)
    if app.config.get('SCHEDULER_ENABLED', False):
        from app.services import SchedulerService
        scheduler = SchedulerService(app)
        
        # Registrar shutdown do scheduler
        import atexit
        atexit.register(scheduler.shutdown)
    
    # Health check
    @app.route('/health', methods=['GET'])
    def health_check():
        return {
            'status': 'healthy',
            'service': 'brag-document-api',
            'version': '1.0.0'
        }
    
    @app.route('/', methods=['GET'])
    def index():
        return {
            'name': 'Brag Document API',
            'version': '1.0.0',
            'docs': '/health'
        }
    
    return app
