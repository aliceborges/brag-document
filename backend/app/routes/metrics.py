"""
Rotas de métricas e estatísticas.
"""

from flask import Blueprint, jsonify, request
from app.utils.auth import require_auth
from app.utils.errors import APIError
from app.utils.validators import parse_date
from app.models import Period, MetricsSnapshot
from app.services.metrics_service import MetricsService
from app.services.ai_service import AIService

metrics_bp = Blueprint('metrics', __name__)


@metrics_bp.route('/dashboard', methods=['GET'])
@require_auth
def get_dashboard(user_id: str):
    """Obtém resumo consolidado para o dashboard"""
    period_id = request.args.get('period_id', type=int)
    
    if not period_id:
        # Retornar resumo de todos os períodos
        periods = Period.query.filter_by(user_id=user_id).all()
        
        if not periods:
            return jsonify({
                'periods': [],
                'summary': {
                    'total_periods': 0,
                    'total_entries': 0,
                    'message': 'Nenhum período criado ainda'
                }
            })
        
        # Usar o período mais recente
        period = max(periods, key=lambda p: p.created_at)
        period_id = period.id
    else:
        period = Period.query.filter_by(id=period_id, user_id=user_id).first()
        if not period:
            raise APIError('Período não encontrado', 404)
    
    metrics_service = MetricsService()
    dashboard_data = metrics_service.get_dashboard_summary(period_id)
    
    return jsonify(dashboard_data)


@metrics_bp.route('/period/<int:period_id>', methods=['GET'])
@require_auth
def get_period_metrics(user_id: str, period_id: int):
    """Obtém métricas detalhadas de um período"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    reference_date = parse_date(request.args.get('date'), 'date')
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    metrics_service = MetricsService()
    metrics = metrics_service.get_or_create_metrics(
        period_id, 
        reference_date,
        force_recalculate=force_refresh
    )
    
    return jsonify({
        'period': period.to_dict(),
        'reference_date': metrics.reference_date.isoformat(),
        'metrics': metrics.data,
        'last_updated': metrics.updated_at.isoformat() if metrics.updated_at else None
    })


@metrics_bp.route('/period/<int:period_id>/timeline', methods=['GET'])
@require_auth
def get_metrics_timeline(user_id: str, period_id: int):
    """Obtém evolução das métricas ao longo do tempo"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    date_from = parse_date(request.args.get('from'), 'from') or period.start_date
    date_to = parse_date(request.args.get('to'), 'to') or period.end_date
    
    metrics_service = MetricsService()
    timeline = metrics_service.get_metrics_for_date_range(period_id, date_from, date_to)
    
    return jsonify({
        'period': period.to_dict(),
        'date_range': {
            'from': date_from.isoformat(),
            'to': date_to.isoformat()
        },
        'timeline': timeline
    })


@metrics_bp.route('/period/<int:period_id>/by-type', methods=['GET'])
@require_auth
def get_metrics_by_type(user_id: str, period_id: int):
    """Obtém métricas agrupadas por tipo de atividade"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    from datetime import date
    from app.models import AIProcessedEntry, DailyEntry
    from app import db
    
    # Buscar todas as entradas processadas
    processed_entries = (
        db.session.query(AIProcessedEntry)
        .join(DailyEntry)
        .filter(DailyEntry.period_id == period_id)
        .all()
    )
    
    # Agrupar por tipo
    by_type = {}
    by_impact = {}
    
    for entry in processed_entries:
        activity_type = entry.classification.get('type', 'unknown')
        impact = entry.classification.get('impact', 'unknown')
        
        if activity_type not in by_type:
            by_type[activity_type] = {'count': 0, 'entries': []}
        by_type[activity_type]['count'] += 1
        by_type[activity_type]['entries'].append({
            'id': entry.entry_id,
            'summary': entry.summary
        })
        
        if impact not in by_impact:
            by_impact[impact] = 0
        by_impact[impact] += 1
    
    return jsonify({
        'period': period.to_dict(),
        'by_type': by_type,
        'by_impact': by_impact
    })


@metrics_bp.route('/period/<int:period_id>/comparison', methods=['GET'])
@require_auth
def get_metrics_comparison(user_id: str, period_id: int):
    """Compara métricas atuais com período anterior"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    from datetime import date
    reference_date = parse_date(request.args.get('date'), 'date') or date.today()
    
    metrics_service = MetricsService()
    comparison = metrics_service.get_comparison_with_previous(period_id, reference_date)
    
    return jsonify(comparison)


@metrics_bp.route('/global', methods=['GET'])
@require_auth
def get_global_metrics(user_id: str):
    """Obtém métricas globais do usuário (todos os períodos)"""
    from app.models import DailyEntry, AIProcessedEntry, Period
    from app import db
    
    # Estatísticas gerais
    total_periods = Period.query.filter_by(user_id=user_id).count()
    total_entries = DailyEntry.query.filter_by(user_id=user_id).count()
    processed_entries = (
        db.session.query(DailyEntry)
        .filter(
            DailyEntry.user_id == user_id,
            DailyEntry.ai_processed.has()
        )
        .count()
    )
    
    # Distribuição por tipo (todos os períodos)
    type_distribution = db.session.query(
        AIProcessedEntry.classification['type'].label('type'),
        db.func.count(AIProcessedEntry.id).label('count')
    ).join(DailyEntry).filter(
        DailyEntry.user_id == user_id
    ).group_by(
        AIProcessedEntry.classification['type']
    ).all()
    
    return jsonify({
        'overview': {
            'total_periods': total_periods,
            'total_entries': total_entries,
            'processed_entries': processed_entries,
            'processing_rate': round((processed_entries / total_entries * 100), 2) if total_entries > 0 else 0
        },
        'type_distribution': [
            {'type': t.type, 'count': t.count} for t in type_distribution
        ]
    })
