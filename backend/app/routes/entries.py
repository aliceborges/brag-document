"""
Rotas de gerenciamento de entradas diárias.
"""

from flask import Blueprint, jsonify, request
from app.utils.auth import require_auth
from app.utils.validators import validate_entry_content, parse_date, validate_page_params
from app.utils.errors import APIError
from app.models import DailyEntry, Period, AIProcessedEntry
from app import db

entries_bp = Blueprint('entries', __name__)


@entries_bp.route('', methods=['GET'])
@require_auth
def list_entries(user_id: str):
    """Lista entradas do usuário com filtros"""
    period_id = request.args.get('period_id', type=int)
    date_from = parse_date(request.args.get('date_from'), 'date_from')
    date_to = parse_date(request.args.get('date_to'), 'date_to')
    page, per_page = validate_page_params(
        request.args.get('page'),
        request.args.get('per_page')
    )
    
    query = DailyEntry.query.filter_by(user_id=user_id)
    
    if period_id:
        # Verificar se período pertence ao usuário
        period = Period.query.filter_by(id=period_id, user_id=user_id).first()
        if not period:
            raise APIError('Período não encontrado', 404)
        query = query.filter_by(period_id=period_id)
    
    if date_from:
        query = query.filter(DailyEntry.date >= date_from)
    
    if date_to:
        query = query.filter(DailyEntry.date <= date_to)
    
    # Ordenação
    query = query.order_by(DailyEntry.date.desc())
    
    # Paginação
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    
    return jsonify({
        'entries': [e.to_dict(include_ai=True) for e in pagination.items],
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total': pagination.total,
            'pages': pagination.pages,
            'has_next': pagination.has_next,
            'has_prev': pagination.has_prev
        }
    })


@entries_bp.route('', methods=['POST'])
@require_auth
def create_entry(user_id: str):
    """Cria uma nova entrada diária"""
    data = request.get_json()
    
    if not data:
        raise APIError('Dados obrigatórios', 400)
    
    period_id = data.get('period_id')
    if not period_id:
        raise APIError('period_id é obrigatório', 400)
    
    # Verificar se período pertence ao usuário
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    if not period:
        raise APIError('Período não encontrado', 404)
    
    # Validar conteúdo
    content = validate_entry_content(data.get('content'))
    
    # Validar/parsear data
    entry_date = parse_date(data.get('date'), 'date') or __import__('datetime').date.today()
    
    # Verificar se já existe entrada para esta data
    existing = DailyEntry.query.filter_by(
        user_id=user_id,
        date=entry_date
    ).first()
    
    if existing:
        # Atualizar entrada existente
        existing.content = content
        existing.period_id = period_id
        db.session.commit()
        
        return jsonify({
            'message': 'Entrada atualizada com sucesso',
            'entry': existing.to_dict()
        })
    
    # Criar nova entrada
    entry = DailyEntry(
        user_id=user_id,
        period_id=period_id,
        date=entry_date,
        content=content
    )
    
    db.session.add(entry)
    db.session.commit()
    
    return jsonify({
        'message': 'Entrada criada com sucesso',
        'entry': entry.to_dict()
    }), 201


@entries_bp.route('/<int:entry_id>', methods=['GET'])
@require_auth
def get_entry(user_id: str, entry_id: int):
    """Obtém detalhes de uma entrada específica"""
    entry = DailyEntry.query.filter_by(id=entry_id, user_id=user_id).first()
    
    if not entry:
        raise APIError('Entrada não encontrada', 404)
    
    return jsonify({
        'entry': entry.to_dict(include_ai=True)
    })


@entries_bp.route('/<int:entry_id>', methods=['PUT'])
@require_auth
def update_entry(user_id: str, entry_id: int):
    """Atualiza uma entrada existente"""
    entry = DailyEntry.query.filter_by(id=entry_id, user_id=user_id).first()
    
    if not entry:
        raise APIError('Entrada não encontrada', 404)
    
    data = request.get_json()
    
    if not data:
        raise APIError('Dados obrigatórios', 400)
    
    if 'content' in data:
        entry.content = validate_entry_content(data['content'])
        
        # Marcar como não processado (vai ser reprocessado)
        if entry.ai_processed:
            db.session.delete(entry.ai_processed)
    
    if 'date' in data:
        entry.date = parse_date(data['date'], 'date')
    
    if 'period_id' in data:
        period_id = data['period_id']
        period = Period.query.filter_by(id=period_id, user_id=user_id).first()
        if not period:
            raise APIError('Período não encontrado', 404)
        entry.period_id = period_id
    
    db.session.commit()
    
    return jsonify({
        'message': 'Entrada atualizada com sucesso',
        'entry': entry.to_dict(include_ai=True)
    })


@entries_bp.route('/<int:entry_id>', methods=['DELETE'])
@require_auth
def delete_entry(user_id: str, entry_id: int):
    """Remove uma entrada"""
    entry = DailyEntry.query.filter_by(id=entry_id, user_id=user_id).first()
    
    if not entry:
        raise APIError('Entrada não encontrada', 404)
    
    db.session.delete(entry)
    db.session.commit()
    
    return jsonify({
        'message': 'Entrada removida com sucesso'
    })


@entries_bp.route('/today', methods=['GET'])
@require_auth
def get_today_entry(user_id: str):
    """Obtém a entrada de hoje (se existir)"""
    from datetime import date
    
    today = date.today()
    entry = DailyEntry.query.filter_by(user_id=user_id, date=today).first()
    
    if not entry:
        return jsonify({'entry': None})
    
    return jsonify({
        'entry': entry.to_dict(include_ai=True)
    })


@entries_bp.route('/search', methods=['GET'])
@require_auth
def search_entries(user_id: str):
    """Busca entradas por texto"""
    query_text = request.args.get('q', '').strip()
    
    if not query_text or len(query_text) < 2:
        raise APIError('Termo de busca muito curto (mínimo 2 caracteres)', 400)
    
    page, per_page = validate_page_params(
        request.args.get('page'),
        request.args.get('per_page')
    )
    
    # Busca em conteúdo e em dados processados
    search_pattern = f'%{query_text}%'
    
    entries = DailyEntry.query.filter(
        DailyEntry.user_id == user_id,
        DailyEntry.content.ilike(search_pattern)
    ).order_by(DailyEntry.date.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'entries': [e.to_dict(include_ai=True) for e in entries.items],
        'query': query_text,
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total': entries.total,
            'pages': entries.pages
        }
    })
