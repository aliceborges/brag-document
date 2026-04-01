"""
Rotas de gerenciamento de projetos.
"""

from flask import Blueprint, jsonify, request
from app.utils.auth import require_auth
from app.utils.validators import parse_date
from app.utils.errors import APIError
from app.models import Project
from app import db

projects_bp = Blueprint('projects', __name__)


@projects_bp.route('', methods=['GET'])
@require_auth
def list_projects(user_id: str):
    """Lista todos os projetos do usuário"""
    status = request.args.get('status')
    importance = request.args.get('importance')
    include_context = request.args.get('include_context', 'false').lower() == 'true'
    
    query = Project.query.filter_by(user_id=user_id)
    
    if status:
        query = query.filter_by(status=status)
    
    if importance:
        query = query.filter_by(importance_level=importance)
    
    # Ordenar por importância (mais importantes primeiro) e depois por nome
    query = query.order_by(
        db.case(
            (Project.importance_level == 'critical', 4),
            (Project.importance_level == 'high', 3),
            (Project.importance_level == 'medium', 2),
            (Project.importance_level == 'low', 1),
            else_=0
        ).desc(),
        Project.name
    )
    
    projects = query.all()
    
    return jsonify({
        'projects': [p.to_dict(include_context=include_context) for p in projects]
    })


@projects_bp.route('', methods=['POST'])
@require_auth
def create_project(user_id: str):
    """Cria um novo projeto"""
    data = request.get_json()
    
    if not data:
        raise APIError('Dados obrigatórios', 400)
    
    name = data.get('name', '').strip()
    if not name:
        raise APIError('Nome do projeto é obrigatório', 400)
    
    business_context = data.get('business_context', '').strip()
    if not business_context:
        raise APIError('Contexto de negócio é obrigatório', 400)
    
    importance_level = data.get('importance_level', 'medium')
    if importance_level not in ['critical', 'high', 'medium', 'low']:
        raise APIError('Nível de importância inválido', 400)
    
    project = Project(
        user_id=user_id,
        name=name,
        code=data.get('code', '').strip() or None,
        description=data.get('description', '').strip() or None,
        business_context=business_context,
        importance_level=importance_level,
        status=data.get('status', 'active'),
        start_date=parse_date(data.get('start_date'), 'start_date'),
        end_date=parse_date(data.get('end_date'), 'end_date'),
        tags=data.get('tags', []),
        stakeholders=data.get('stakeholders', [])
    )
    
    db.session.add(project)
    db.session.commit()
    
    return jsonify({
        'message': 'Projeto criado com sucesso',
        'project': project.to_dict(include_context=True)
    }), 201


@projects_bp.route('/<int:project_id>', methods=['GET'])
@require_auth
def get_project(user_id: str, project_id: int):
    """Obtém detalhes de um projeto"""
    project = Project.query.filter_by(id=project_id, user_id=user_id).first()
    
    if not project:
        raise APIError('Projeto não encontrado', 404)
    
    return jsonify({
        'project': project.to_dict(include_context=True)
    })


@projects_bp.route('/<int:project_id>', methods=['PUT'])
@require_auth
def update_project(user_id: str, project_id: int):
    """Atualiza um projeto"""
    project = Project.query.filter_by(id=project_id, user_id=user_id).first()
    
    if not project:
        raise APIError('Projeto não encontrado', 404)
    
    data = request.get_json()
    
    if not data:
        raise APIError('Dados obrigatórios', 400)
    
    if 'name' in data:
        name = data['name'].strip()
        if not name:
            raise APIError('Nome do projeto é obrigatório', 400)
        project.name = name
    
    if 'code' in data:
        project.code = data['code'].strip() or None
    
    if 'description' in data:
        project.description = data['description'].strip() or None
    
    if 'business_context' in data:
        business_context = data['business_context'].strip()
        if not business_context:
            raise APIError('Contexto de negócio é obrigatório', 400)
        project.business_context = business_context
    
    if 'importance_level' in data:
        if data['importance_level'] not in ['critical', 'high', 'medium', 'low']:
            raise APIError('Nível de importância inválido', 400)
        project.importance_level = data['importance_level']
    
    if 'status' in data:
        project.status = data['status']
    
    if 'start_date' in data:
        project.start_date = parse_date(data['start_date'], 'start_date')
    
    if 'end_date' in data:
        project.end_date = parse_date(data['end_date'], 'end_date')
    
    if 'tags' in data:
        project.tags = data['tags']
    
    if 'stakeholders' in data:
        project.stakeholders = data['stakeholders']
    
    db.session.commit()
    
    return jsonify({
        'message': 'Projeto atualizado com sucesso',
        'project': project.to_dict(include_context=True)
    })


@projects_bp.route('/<int:project_id>', methods=['DELETE'])
@require_auth
def delete_project(user_id: str, project_id: int):
    """Remove um projeto"""
    project = Project.query.filter_by(id=project_id, user_id=user_id).first()
    
    if not project:
        raise APIError('Projeto não encontrado', 404)
    
    db.session.delete(project)
    db.session.commit()
    
    return jsonify({
        'message': 'Projeto removido com sucesso'
    })


@projects_bp.route('/active', methods=['GET'])
@require_auth
def get_active_projects(user_id: str):
    """Obtém apenas projetos ativos (para uso pela IA)"""
    projects = Project.query.filter_by(
        user_id=user_id,
        status='active'
    ).order_by(
        db.case(
            (Project.importance_level == 'critical', 4),
            (Project.importance_level == 'high', 3),
            (Project.importance_level == 'medium', 2),
            (Project.importance_level == 'low', 1),
            else_=0
        ).desc()
    ).all()
    
    return jsonify({
        'projects': [p.to_dict(include_context=True) for p in projects]
    })


@projects_bp.route('/summary', methods=['GET'])
@require_auth
def get_projects_summary(user_id: str):
    """Obtém resumo dos projetos para relatórios"""
    projects = Project.query.filter_by(user_id=user_id).all()
    
    summary = {
        'total': len(projects),
        'by_status': {},
        'by_importance': {},
        'active_projects': []
    }
    
    for project in projects:
        # Contagem por status
        status = project.status
        summary['by_status'][status] = summary['by_status'].get(status, 0) + 1
        
        # Contagem por importância
        importance = project.importance_level
        summary['by_importance'][importance] = summary['by_importance'].get(importance, 0) + 1
        
        # Projetos ativos com contexto
        if project.is_active:
            summary['active_projects'].append({
                'id': project.id,
                'name': project.name,
                'code': project.code,
                'importance_level': project.importance_level,
                'business_context': project.business_context,
                'tags': project.tags
            })
    
    return jsonify(summary)
