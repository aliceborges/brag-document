"""
Rotas de autenticação.
"""

from flask import Blueprint, jsonify, request
from app.utils.auth import require_auth, get_current_user_id

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/me', methods=['GET'])
@require_auth
def get_current_user(user_id: str):
    """Retorna informações do usuário atual"""
    from app.models import User
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'Usuário não encontrado'}), 404
    
    return jsonify({
        'user': user.to_dict()
    })


@auth_bp.route('/sync', methods=['POST'])
@require_auth
def sync_user(user_id: str):
    """
    Sincroniza usuário do Clerk com banco local.
    Chamado pelo frontend após login.
    """
    from app.models import User
    from app import db
    
    data = request.get_json() or {}
    email = data.get('email')
    
    user = User.query.get(user_id)
    
    if user:
        # Atualiza email se mudou
        if email and user.email != email:
            user.email = email
            db.session.commit()
        
        return jsonify({
            'message': 'Usuário sincronizado',
            'user': user.to_dict()
        })
    else:
        # Cria novo usuário
        user = User(
            id=user_id,
            email=email or f'{user_id}@placeholder.com'
        )
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'Usuário criado',
            'user': user.to_dict()
        }), 201


@auth_bp.route('/health', methods=['GET'])
def health_check():
    """Health check da API de autenticação"""
    return jsonify({
        'status': 'ok',
        'auth': 'active'
    })
