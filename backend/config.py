"""
Configurações da aplicação Flask.
Suporta diferentes ambientes: development, testing, production.
"""

import os
from datetime import timedelta


class Config:
    """Configuração base"""
    
    # Flask
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    
    # SQLAlchemy
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_size': 10,
        'pool_recycle': 3600,
        'pool_pre_ping': True
    }
    
    # CORS
    CORS_ORIGINS = os.getenv('CORS_ORIGINS', 'http://localhost:5173,http://localhost:3000').split(',')
    
    # Clerk Auth
    CLERK_ISSUER_URL = os.getenv('CLERK_ISSUER_URL')
    CLERK_AUDIENCE = os.getenv('CLERK_AUDIENCE')
    CLERK_JWKS_URL = os.getenv('CLERK_JWKS_URL')
    CLERK_JWT_SECRET = os.getenv('CLERK_JWT_SECRET')
    CLERK_BYPASS_AUTH = os.getenv('CLERK_BYPASS_AUTH', 'false').lower() == 'true'
    
    # AI Configuration
    AI_PROVIDER = os.getenv('AI_PROVIDER', 'mock')  # mock, openai, anthropic
    AI_API_KEY = os.getenv('AI_API_KEY')
    AI_MODEL = os.getenv('AI_MODEL')
    
    # Scheduler
    SCHEDULER_ENABLED = os.getenv('SCHEDULER_ENABLED', 'false').lower() == 'true'
    SCHEDULER_TYPE = os.getenv('SCHEDULER_TYPE', 'apscheduler')  # apscheduler, celery
    SCHEDULER_TIMEZONE = os.getenv('SCHEDULER_TIMEZONE', 'UTC')
    SCHEDULER_DAILY_PROCESSING = os.getenv('SCHEDULER_DAILY_PROCESSING', 'true').lower() == 'true'
    SCHEDULER_MONTHLY_AGGREGATION = os.getenv('SCHEDULER_MONTHLY_AGGREGATION', 'true').lower() == 'true'
    SCHEDULER_CLEANUP = os.getenv('SCHEDULER_CLEANUP', 'true').lower() == 'true'
    
    # Rate Limiting
    RATELIMIT_ENABLED = os.getenv('RATELIMIT_ENABLED', 'true').lower() == 'true'
    RATELIMIT_STORAGE_URI = os.getenv('RATELIMIT_STORAGE_URI', 'memory://')


class DevelopmentConfig(Config):
    """Configuração de desenvolvimento"""
    DEBUG = True
    
    # SQLite para desenvolvimento local
    SQLALCHEMY_DATABASE_URI = os.getenv(
        'DATABASE_URL', 
        'sqlite:///brag_document.db'
    )
    
    # Bypass auth em desenvolvimento para facilitar testes
    CLERK_BYPASS_AUTH = os.getenv('CLERK_BYPASS_AUTH', 'true').lower() == 'true'
    
    # AI Mock por padrão em dev
    AI_PROVIDER = os.getenv('AI_PROVIDER', 'mock')


class TestingConfig(Config):
    """Configuração de testes"""
    TESTING = True
    DEBUG = True
    
    # SQLite em memória para testes
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    
    # Desabilitar rate limiting em testes
    RATELIMIT_ENABLED = False
    
    # Bypass auth
    CLERK_BYPASS_AUTH = True
    
    # AI Mock
    AI_PROVIDER = 'mock'
    
    # Scheduler desabilitado em testes
    SCHEDULER_ENABLED = False


class ProductionConfig(Config):
    """Configuração de produção"""
    DEBUG = False
    
    # Auth obrigatório em produção
    CLERK_BYPASS_AUTH = False
    
    # AI Provider deve ser configurado
    AI_PROVIDER = os.getenv('AI_PROVIDER', 'openai')
    
    # Scheduler habilitado em produção
    SCHEDULER_ENABLED = os.getenv('SCHEDULER_ENABLED', 'true').lower() == 'true'
    
    def __init__(self):
        # PostgreSQL em produção (Supabase ou outro)
        db_url = os.getenv('DATABASE_URL')
        
        if not db_url:
            raise ValueError('DATABASE_URL é obrigatória em produção')
        
        self.SQLALCHEMY_DATABASE_URI = db_url
        
        # Forçar SSL para PostgreSQL
        if db_url.startswith('postgresql'):
            self.SQLALCHEMY_ENGINE_OPTIONS = {
                **Config.SQLALCHEMY_ENGINE_OPTIONS,
                'connect_args': {
                    'sslmode': 'require'
                }
            }


# Mapeamento de configurações
config_by_name = {
    'development': DevelopmentConfig,
    'testing': TestingConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}


def get_config():
    """Retorna a configuração baseada na variável de ambiente FLASK_ENV"""
    env = os.getenv('FLASK_ENV', 'development')
    return config_by_name.get(env, DevelopmentConfig)
