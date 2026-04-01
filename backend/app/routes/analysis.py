"""
Rotas de análises e relatórios gerados pela IA.
"""

from flask import Blueprint, jsonify, request
from app.utils.auth import require_auth
from app.utils.errors import APIError
from app.utils.validators import parse_date
from app.models import Period, AIAnalysis, AIProcessedEntry, DailyEntry, Project
from app.services.ai_service import AIService
from app import db
from datetime import date, datetime
from calendar import monthrange

analysis_bp = Blueprint('analysis', __name__)


@analysis_bp.route('/period/<int:period_id>', methods=['GET'])
@require_auth
def get_period_analysis(user_id: str, period_id: int):
    """Obtém análises de um período"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    analysis_type = request.args.get('type')  # daily, monthly, final
    
    query = AIAnalysis.query.filter_by(period_id=period_id)
    
    if analysis_type:
        query = query.filter_by(type=analysis_type)
    
    analyses = query.order_by(AIAnalysis.created_at.desc()).all()
    
    return jsonify({
        'period': period.to_dict(),
        'analyses': [a.to_dict() for a in analyses]
    })


@analysis_bp.route('/period/<int:period_id>/monthly', methods=['POST'])
@require_auth
def generate_monthly_analysis(user_id: str, period_id: int):
    """Gera análise mensal para um período"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    data = request.get_json() or {}
    year = data.get('year') or date.today().year
    month = data.get('month') or date.today().month
    
    # Primeiro e último dia do mês
    first_day = date(year, month, 1)
    last_day = date(year, month, monthrange(year, month)[1])
    
    # Buscar entradas processadas do mês
    processed_entries = (
        db.session.query(AIProcessedEntry)
        .join(DailyEntry)
        .filter(
            DailyEntry.period_id == period_id,
            DailyEntry.date >= first_day,
            DailyEntry.date <= last_day
        )
        .all()
    )
    
    if not processed_entries:
        return jsonify({
            'message': f'Nenhuma entrada encontrada para {month:02d}/{year}',
            'analysis': None
        })
    
    # Gerar resumo
    ai_service = AIService()
    summary = ai_service.generate_monthly_summary(processed_entries, month, year)
    metrics = ai_service.aggregate_metrics(processed_entries)
    
    # Salvar ou atualizar análise
    analysis = AIAnalysis.query.filter_by(
        period_id=period_id,
        type='monthly',
        reference_date=first_day
    ).first()
    
    if analysis:
        analysis.summary = summary
        analysis.structured_data = metrics
    else:
        analysis = AIAnalysis(
            period_id=period_id,
            type='monthly',
            reference_date=first_day,
            summary=summary,
            structured_data=metrics
        )
        db.session.add(analysis)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Análise mensal gerada com sucesso',
        'analysis': analysis.to_dict()
    })


@analysis_bp.route('/period/<int:period_id>/final', methods=['POST'])
@require_auth
def generate_final_analysis(user_id: str, period_id: int):
    """Gera relatório final do período"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    # Buscar todas as entradas processadas do período
    processed_entries = (
        db.session.query(AIProcessedEntry)
        .join(DailyEntry)
        .filter(DailyEntry.period_id == period_id)
        .all()
    )
    
    if not processed_entries:
        return jsonify({
            'message': 'Nenhuma entrada processada encontrada para este período',
            'analysis': None
        })
    
    # Buscar projetos do usuário para contexto
    projects = Project.query.filter_by(user_id=user_id).all()
    projects_data = [p.to_dict(include_context=True) for p in projects]
    
    # Gerar relatório final
    ai_service = AIService()
    final_report = ai_service.generate_final_summary(processed_entries, period.name, projects_data)
    metrics = ai_service.aggregate_metrics(processed_entries)
    
    # Salvar ou atualizar análise final
    analysis = AIAnalysis.query.filter_by(
        period_id=period_id,
        type='final'
    ).first()
    
    if analysis:
        analysis.summary = final_report
        analysis.structured_data = metrics
    else:
        analysis = AIAnalysis(
            period_id=period_id,
            type='final',
            summary=final_report,
            structured_data=metrics
        )
        db.session.add(analysis)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Relatório final gerado com sucesso',
        'analysis': analysis.to_dict()
    })


@analysis_bp.route('/period/<int:period_id>/custom', methods=['POST'])
@require_auth
def generate_custom_analysis(user_id: str, period_id: int):
    """
    Gera relatório personalizado para um range de datas específico.
    Útil para quarters, sprints, ou períodos arbitrários.
    """
    from datetime import datetime
    
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    data = request.get_json() or {}
    
    # Parsear datas
    start_date_str = data.get('start_date')
    end_date_str = data.get('end_date')
    report_name = data.get('name', 'Relatório Personalizado')
    
    if not start_date_str or not end_date_str:
        raise APIError('start_date e end_date são obrigatórios', 400)
    
    try:
        start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
    except ValueError:
        raise APIError('Formato de data inválido. Use YYYY-MM-DD', 400)
    
    if start_date > end_date:
        raise APIError('Data inicial não pode ser posterior à data final', 400)
    
    # Buscar entradas processadas no range
    processed_entries = (
        db.session.query(AIProcessedEntry)
        .join(DailyEntry)
        .filter(
            DailyEntry.period_id == period_id,
            DailyEntry.date >= start_date,
            DailyEntry.date <= end_date
        )
        .all()
    )
    
    if not processed_entries:
        return jsonify({
            'message': f'Nenhuma entrada encontrada para o período {start_date} - {end_date}',
            'analysis': None
        })
    
    # Buscar projetos do usuário para contexto
    projects = Project.query.filter_by(user_id=user_id).all()
    projects_data = [p.to_dict(include_context=True) for p in projects]
    
    # Gerar relatório customizado
    ai_service = AIService()
    
    # Criar nome do período com as datas
    period_label = f"{report_name} ({start_date.strftime('%d/%m/%Y')} - {end_date.strftime('%d/%m/%Y')})"
    
    custom_report = ai_service.generate_final_summary(
        processed_entries, 
        period_label, 
        projects_data
    )
    metrics = ai_service.aggregate_metrics(processed_entries)
    
    # Salvar análise customizada
    analysis = AIAnalysis(
        period_id=period_id,
        type='custom',
        reference_date=start_date,
        summary=custom_report,
        structured_data={
            **metrics,
            'custom_period': {
                'name': report_name,
                'start_date': start_date.isoformat(),
                'end_date': end_date.isoformat(),
            }
        }
    )
    db.session.add(analysis)
    db.session.commit()
    
    return jsonify({
        'message': 'Relatório personalizado gerado com sucesso',
        'analysis': analysis.to_dict()
    })


@analysis_bp.route('/period/<int:period_id>/custom-reports', methods=['GET'])
@require_auth
def get_custom_reports(user_id: str, period_id: int):
    """Lista todos os relatórios customizados de um período"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    analyses = AIAnalysis.query.filter_by(
        period_id=period_id,
        type='custom'
    ).order_by(AIAnalysis.created_at.desc()).all()
    
    return jsonify({
        'period': period.to_dict(),
        'analyses': [a.to_dict() for a in analyses]
    })


@analysis_bp.route('/period/<int:period_id>/final', methods=['GET'])
@require_auth
def get_final_analysis(user_id: str, period_id: int):
    """Obtém relatório final do período (se existir)"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    analysis = AIAnalysis.query.filter_by(
        period_id=period_id,
        type='final'
    ).first()
    
    if not analysis:
        return jsonify({
            'message': 'Relatório final ainda não gerado',
            'analysis': None
        })
    
    return jsonify({
        'analysis': analysis.to_dict()
    })


@analysis_bp.route('/period/<int:period_id>/insights', methods=['GET'])
@require_auth
def get_insights(user_id: str, period_id: int):
    """Obtém insights automáticos baseados nos dados"""
    period = Period.query.filter_by(id=period_id, user_id=user_id).first()
    
    if not period:
        raise APIError('Período não encontrado', 404)
    
    from app.services.metrics_service import MetricsService
    
    metrics_service = MetricsService()
    dashboard = metrics_service.get_dashboard_summary(period_id)
    
    metrics = dashboard.get('metrics', {})
    
    # Gerar insights baseados nas métricas
    insights = []
    
    # Insight sobre volume
    total = metrics.get('total_entries', 0)
    if total == 0:
        insights.append({
            'type': 'warning',
            'message': 'Você ainda não registrou nenhuma atividade neste período.'
        })
    elif total < 10:
        insights.append({
            'type': 'info',
            'message': f'Você registrou {total} atividades. Continue registrando para ter insights mais completos!'
        })
    else:
        insights.append({
            'type': 'success',
            'message': f'Excelente! Você já registrou {total} atividades neste período.'
        })
    
    # Insight sobre impacto
    high_impact_pct = metrics.get('high_impact_percentage', 0)
    if high_impact_pct > 50:
        insights.append({
            'type': 'success',
            'message': f'{high_impact_pct}% das suas atividades são de alto impacto. Ótimo trabalho!'
        })
    elif high_impact_pct > 0:
        insights.append({
            'type': 'info',
            'message': f'{high_impact_pct}% das suas atividades são de alto impacto. Tente documentar mais conquistas significativas.'
        })
    
    # Insight sobre tipos de atividade
    by_type = metrics.get('activities_by_type', {})
    if by_type:
        main_type = max(by_type.items(), key=lambda x: x[1])
        insights.append({
            'type': 'info',
            'message': f'Sua principal categoria é "{main_type[0]}" com {main_type[1]} registros.'
        })
    
    # Alerta sobre entradas não processadas
    unprocessed = dashboard.get('unprocessed_entries', 0)
    if unprocessed > 0:
        insights.append({
            'type': 'warning',
            'message': f'Você tem {unprocessed} entrada(s) aguardando processamento pela IA.'
        })
    
    return jsonify({
        'period': period.to_dict(),
        'insights': insights,
        'metrics_summary': {
            'total_entries': total,
            'high_impact_percentage': high_impact_pct,
            'activities_by_type': by_type
        }
    })
