"""
Rotas de processamento de IA.
"""

from flask import Blueprint, jsonify, request
from app.utils.auth import require_auth
from app.utils.errors import APIError
from app.models import DailyEntry, AIProcessedEntry, Period, AIAnalysis, Project
from app.services.ai_service import AIService
from app.services.metrics_service import MetricsService
from app import db

ai_bp = Blueprint('ai', __name__)


def get_user_projects(user_id: str) -> list:
    """Obtém projetos ativos do usuário para contexto da IA"""
    projects = Project.query.filter_by(
        user_id=user_id,
        status='active'
    ).all()
    return [p.to_dict(include_context=True) for p in projects]


@ai_bp.route('/process-entry/<int:entry_id>', methods=['POST'])
@require_auth
def process_single_entry(user_id: str, entry_id: int):
    """
    Processa uma entrada específica com IA.
    Se já foi processada, retorna o resultado existente (idempotente).
    """
    entry = DailyEntry.query.filter_by(id=entry_id, user_id=user_id).first()
    
    if not entry:
        raise APIError('Entrada não encontrada', 404)
    
    # Verificar se já foi processado
    if entry.ai_processed:
        return jsonify({
            'message': 'Entrada já processada',
            'processed': entry.ai_processed.to_dict(),
            'entry': entry.to_dict(include_ai=True)
        })
    
    # Buscar projetos do usuário para contexto
    projects = get_user_projects(user_id)
    
    # Processar com IA
    ai_service = AIService()
    result = ai_service.process_entry(entry.content, projects)
    
    # Salvar resultado
    processed = AIProcessedEntry(
        entry_id=entry.id,
        classification=result.classification,
        extracted_data=result.extracted_data,
        summary=result.summary,
        related_projects=result.related_projects
    )
    
    db.session.add(processed)
    db.session.commit()
    
    # Atualizar métricas
    metrics_service = MetricsService(ai_service)
    metrics_service.update_metrics_for_entry(entry.id)
    
    return jsonify({
        'message': 'Entrada processada com sucesso',
        'processed': processed.to_dict(),
        'entry': entry.to_dict(include_ai=True)
    })


@ai_bp.route('/process-pending', methods=['POST'])
@require_auth
def process_pending_entries(user_id: str):
    """
    Processa todas as entradas pendentes do usuário.
    Útil para processamento em lote.
    """
    # Buscar entradas não processadas
    pending = (
        db.session.query(DailyEntry)
        .filter(
            DailyEntry.user_id == user_id,
            ~DailyEntry.ai_processed.has()
        )
        .all()
    )
    
    if not pending:
        return jsonify({
            'message': 'Nenhuma entrada pendente de processamento',
            'processed_count': 0
        })
    
    # Buscar projetos do usuário para contexto
    projects = get_user_projects(user_id)
    
    ai_service = AIService()
    metrics_service = MetricsService(ai_service)
    
    processed_count = 0
    errors = []
    
    for entry in pending:
        try:
            result = ai_service.process_entry(entry.content, projects)
            
            processed = AIProcessedEntry(
                entry_id=entry.id,
                classification=result.classification,
                extracted_data=result.extracted_data,
                summary=result.summary,
                related_projects=result.related_projects
            )
            
            db.session.add(processed)
            processed_count += 1
            
        except Exception as e:
            errors.append({'entry_id': entry.id, 'error': str(e)})
            continue
    
    db.session.commit()
    
    # Atualizar métricas para cada período afetado
    affected_periods = set(entry.period_id for entry in pending)
    for period_id in affected_periods:
        from datetime import date
        metrics_service.get_or_create_metrics(period_id, date.today(), force_recalculate=True)
    
    return jsonify({
        'message': f'{processed_count} entradas processadas',
        'processed_count': processed_count,
        'errors': errors if errors else None
    })


@ai_bp.route('/reprocess/<int:entry_id>', methods=['POST'])
@require_auth
def reprocess_entry(user_id: str, entry_id: int):
    """
    Força o reprocessamento de uma entrada já processada.
    Útil quando o modelo de IA é atualizado.
    """
    entry = DailyEntry.query.filter_by(id=entry_id, user_id=user_id).first()
    
    if not entry:
        raise APIError('Entrada não encontrada', 404)
    
    # Buscar projetos do usuário para contexto
    projects = get_user_projects(user_id)
    
    # Remover processamento anterior
    if entry.ai_processed:
        db.session.delete(entry.ai_processed)
        db.session.commit()
    
    # Processar novamente
    ai_service = AIService()
    result = ai_service.process_entry(entry.content, projects)
    
    processed = AIProcessedEntry(
        entry_id=entry.id,
        classification=result.classification,
        extracted_data=result.extracted_data,
        summary=result.summary,
        related_projects=result.related_projects
    )
    
    db.session.add(processed)
    db.session.commit()
    
    # Atualizar métricas
    metrics_service = MetricsService(ai_service)
    metrics_service.update_metrics_for_entry(entry.id)
    
    return jsonify({
        'message': 'Entrada reprocessada com sucesso',
        'processed': processed.to_dict(),
        'entry': entry.to_dict(include_ai=True)
    })


@ai_bp.route('/batch-status', methods=['GET'])
@require_auth
def get_batch_status(user_id: str):
    """Obtém status de processamento em lote"""
    total_entries = DailyEntry.query.filter_by(user_id=user_id).count()
    processed_entries = (
        db.session.query(DailyEntry)
        .filter(
            DailyEntry.user_id == user_id,
            DailyEntry.ai_processed.has()
        )
        .count()
    )
    
    unprocessed = total_entries - processed_entries
    
    return jsonify({
        'total_entries': total_entries,
        'processed_entries': processed_entries,
        'unprocessed_entries': unprocessed,
        'progress_percentage': round((processed_entries / total_entries * 100), 2) if total_entries > 0 else 100
    })


@ai_bp.route('/preview', methods=['POST'])
@require_auth
def preview_processing(user_id: str):
    """
    Pré-visualiza o processamento de uma entrada sem salvar.
    Útil para mostrar ao usuário o que a IA vai extrair.
    """
    data = request.get_json()
    
    if not data or not data.get('content'):
        raise APIError('Conteúdo é obrigatório', 400)
    
    content = data['content']
    
    # Buscar projetos do usuário para contexto
    projects = get_user_projects(user_id)
    
    ai_service = AIService()
    result = ai_service.process_entry(content, projects)
    
    return jsonify({
        'preview': {
            'summary': result.summary,
            'classification': result.classification,
            'extracted_data': result.extracted_data,
            'related_projects': result.related_projects
        }
    })
