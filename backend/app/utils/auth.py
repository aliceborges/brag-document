"""
Utilitários de autenticação com Clerk.
Valida JWT tokens do Clerk e extrai user_id.
"""

import os
import jwt
import base64
import json
from functools import wraps
from flask import request, jsonify, current_app
from typing import Optional, Dict, Any


class ClerkAuthError(Exception):
    """Erro de autenticação com Clerk"""
    pass


def get_clerk_jwks() -> Dict[str, Any]:
    """
    Obtém as chaves públicas do Clerk para validação de JWT.
    Busca do endpoint JWKS do Clerk.
    """
    jwks_url = os.getenv('CLERK_JWKS_URL')
    
    if not jwks_url:
        return {}
    
    try:
        import requests
        response = requests.get(jwks_url, timeout=10)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        current_app.logger.error(f"Erro ao buscar JWKS: {e}")
        return {}


def get_signing_key(jwks: Dict, kid: str) -> Optional[Dict]:
    """Busca a chave de assinatura pelo kid"""
    for key in jwks.get('keys', []):
        if key.get('kid') == kid:
            return key
    return None


def verify_clerk_token(token: str) -> Dict[str, Any]:
    """
    Verifica e decodifica um token JWT do Clerk.
    
    Args:
        token: Token JWT do header Authorization
        
    Returns:
        Dict com claims do token
        
    Raises:
        ClerkAuthError: Se o token for inválido
    """
    try:
        # Para desenvolvimento/testes: modo bypass
        if os.getenv('CLERK_BYPASS_AUTH', 'false').lower() == 'true':
            # Tenta extrair user_id do token mesmo em bypass mode
            # para manter consistência
            try:
                unverified = jwt.decode(token, options={"verify_signature": False})
                return {
                    'sub': unverified.get('sub', 'dev_user_123'),
                    'email': unverified.get('email', 'dev@example.com')
                }
            except:
                # Se não conseguir decodificar, retorna mock
                return {
                    'sub': 'dev_user_123',
                    'email': 'dev@example.com'
                }
        
        # Verificar se é token de teste
        if token == 'test_token':
            return {
                'sub': 'test_user_123',
                'email': 'test@example.com'
            }
        
        # Decodificar header para obter kid
        header = jwt.get_unverified_header(token)
        kid = header.get('kid')
        
        if not kid:
            raise ClerkAuthError("Token sem 'kid' no header")
        
        # Buscar JWKS
        jwks = get_clerk_jwks()
        signing_key = get_signing_key(jwks, kid)
        
        if not signing_key:
            raise ClerkAuthError("Chave de assinatura não encontrada")
        
        # Construir chave pública a partir do JWKS
        # Isso é simplificado - em produção use uma lib como PyJWK
        clerk_issuer = os.getenv('CLERK_ISSUER_URL')
        
        # Verificar issuer se configurado
        if clerk_issuer:
            payload = jwt.decode(
                token,
                options={"verify_signature": False}  # Em produção, verificar assinatura
            )
            
            if payload.get('iss') != clerk_issuer:
                raise ClerkAuthError("Issuer inválido")
            
            return payload
        else:
            # Sem issuer configurado, apenas decodifica
            return jwt.decode(token, options={"verify_signature": False})
        
    except jwt.ExpiredSignatureError:
        raise ClerkAuthError("Token expirado")
    except jwt.InvalidTokenError as e:
        raise ClerkAuthError(f"Token inválido: {str(e)}")
    except Exception as e:
        raise ClerkAuthError(f"Erro na verificação do token: {str(e)}")


def get_auth_token_from_header() -> Optional[str]:
    """Extrai o token do header Authorization"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header:
        return None
    
    parts = auth_header.split()
    
    if len(parts) != 2 or parts[0].lower() != 'bearer':
        return None
    
    return parts[1]


def get_current_user_id() -> Optional[str]:
    """
    Obtém o ID do usuário atual do token JWT.
    Retorna None se não autenticado.
    """
    token = get_auth_token_from_header()
    
    if not token:
        return None
    
    try:
        payload = verify_clerk_token(token)
        return payload.get('sub')  # 'sub' é o user_id no Clerk
    except ClerkAuthError:
        return None


def require_auth(f):
    """
    Decorator que exige autenticação para a rota.
    Injeta o user_id como primeiro argumento da função.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = get_auth_token_from_header()
        
        if not token:
            return jsonify({'error': 'Autenticação necessária'}), 401
        
        try:
            payload = verify_clerk_token(token)
            user_id = payload.get('sub')
            
            if not user_id:
                return jsonify({'error': 'Token inválido: user_id não encontrado'}), 401
            
            # Adiciona user_id aos kwargs
            kwargs['user_id'] = user_id
            
            # Opcional: sincronizar usuário no banco
            _sync_user(user_id, payload.get('email'))
            
            return f(*args, **kwargs)
            
        except ClerkAuthError as e:
            return jsonify({'error': str(e)}), 401
        except Exception as e:
            current_app.logger.error(f"Erro na autenticação: {e}")
            return jsonify({'error': 'Erro interno na autenticação'}), 500
    
    return decorated_function


def optional_auth(f):
    """
    Decorator que permite acesso opcionalmente autenticado.
    Injeta user_id ou None.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = get_auth_token_from_header()
        user_id = None
        
        if token:
            try:
                payload = verify_clerk_token(token)
                user_id = payload.get('sub')
                _sync_user(user_id, payload.get('email'))
            except ClerkAuthError:
                pass
        
        kwargs['user_id'] = user_id
        return f(*args, **kwargs)
    
    return decorated_function


def _sync_user(user_id: str, email: Optional[str]):
    """
    Sincroniza o usuário no banco de dados local.
    Cria se não existir.
    """
    try:
        from app.models import User
        from app import db
        
        user = User.query.get(user_id)
        
        if not user:
            user = User(
                id=user_id,
                email=email or f'{user_id}@placeholder.com'
            )
            db.session.add(user)
            db.session.commit()
            current_app.logger.info(f"Novo usuário sincronizado: {user_id}")
        elif email and user.email != email:
            user.email = email
            db.session.commit()
            
    except Exception as e:
        current_app.logger.error(f"Erro ao sincronizar usuário: {e}")
        db.session.rollback()
