"""
Rotas de gerenciamento de períodos.
"""

from flask import Blueprint, jsonify, request
from app.utils.auth import require_auth
from app.utils.validators import validate_date_range, validate_period_name, parse_date
from app.utils.errors import APIError
from app.models import Period, DailyEntry
from app import db

periods_bp = Blueprint('periods', __name__)


@periods_bp.route('', methods=['GET'])
@require_auth
def list_periods(user_id: str):
    """Lista todos os períodos do usuário"""
    periods = Period.query.filter_by(user_id=user_id).order_by(Period.created_at.desc()).all()
    
    return jsonify({
        'periods': [p.to_dict() for p in periods]
    })


@periods_bp.route('', methods=['POST'])
@require_auth
def create_period(user_id: str):
    """Cria um novo período"""
    data = request.get_json()
    
    if not data:
        raise APIError('Dados obrigatórios', 400)
    
    name = validate_period_name(data.get('name'))
    start_date = parse_date(data.get('start_date'), 'start_date')
    end_date = parse_date(data.get('end_date'), 'end_date')
    
    start_date, end_date = validate_date_range(start_date, end_date)
    
    period = Period(
        user_id=user_id,
        name=name,
        start_date=start_date,
        end_date=end_date
    )
    
    db.session.add(period)
    db.session.commit()
    
    return jsonify({
        'message': 'Período criado com sucesso',
        'period': period.to_dict()
    }), 201


@periods_bp.route('/<int:period_id>', methods=['GET'])
@require_auth
def get_period(user_id: str, period_id: int):
    """Obtém detalhes de um período específico"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    # Contagem de entradas por tipo
    entries_with_ai = DailyEntry.query.filter_by(period_id=period_id).all()
    
    processed_count = sum(1 for e in entries_with_ai if e.ai_processed)
    unprocessed_count = len(entries_with_ai) - processed_count
    
    return jsonify({
        'period': period.to_dict(),
        'stats': {
            'total_entries': len(entries_with_ai),
            'processed_entries': processed_count,
            'unprocessed_entries': unprocessed_count
        }
    })


@periods_bp.route('/<int:period_id>', methods=['PUT'])
@require_auth
def update_period(user_id: str, period_id: int):
    """Atualiza um período"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    data = request.get_json()
    
    if not data:
        raise APIError('Dados obrigatórios', 400)
    
    if 'name' in data:
        period.name = validate_period_name(data['name'])
    
    if 'start_date' in data or 'end_date' in data:
        start_date = parse_date(data.get('start_date'), 'start_date') or period.start_date
        end_date = parse_date(data.get('end_date'), 'end_date') or period.end_date
        period.start_date, period.end_date = validate_date_range(start_date, end_date)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Período atualizado com sucesso',
        'period': period.to_dict()
    })


@periods_bp.route('/<int:period_id>', methods=['DELETE'])
@require_auth
def delete_period(user_id: str, period_id: int):
    """Remove um período e todas as suas entradas"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    db.session.delete(period)
    db.session.commit()
    
    return jsonify({
        'message': 'Período removido com sucesso'
    })


@periods_bp.route('/<int:period_id>/timeline', methods=['GET'])
@require_auth
def get_period_timeline(user_id: str, period_id: int):
    """Obtém timeline de atividades do período"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    entries = DailyEntry.query.filter_by(period_id=period_id).order_by(DailyEntry.date.desc()).all()
    
    return jsonify({
        'period': period.to_dict(),
        'entries': [e.to_dict(include_ai=True) for e in entries]
    })
