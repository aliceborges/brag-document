"""
Utilitários de tratamento de erros da API.
"""

from flask import Flask, jsonify
from werkzeug.exceptions import HTTPException


class APIError(Exception):
    """Exceção customizada para erros da API"""
    
    def __init__(self, message: str, status_code: int = 400, payload: dict = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.payload = payload or {}
    
    def to_dict(self):
        rv = dict(self.payload)
        rv['error'] = self.message
        return rv


def register_error_handlers(app: Flask):
    """Registra handlers de erro na aplicação Flask"""
    
    @app.errorhandler(APIError)
    def handle_api_error(error: APIError):
        response = jsonify(error.to_dict())
        response.status_code = error.status_code
        return response
    
    @app.errorhandler(400)
    def handle_bad_request(error):
        return jsonify({
            'error': 'Requisição inválida',
            'message': str(error.description) if hasattr(error, 'description') else 'Bad request'
        }), 400
    
    @app.errorhandler(401)
    def handle_unauthorized(error):
        return jsonify({
            'error': 'Não autorizado',
            'message': 'Autenticação necessária para acessar este recurso'
        }), 401
    
    @app.errorhandler(403)
    def handle_forbidden(error):
        return jsonify({
            'error': 'Acesso negado',
            'message': 'Você não tem permissão para acessar este recurso'
        }), 403
    
    @app.errorhandler(404)
    def handle_not_found(error):
        return jsonify({
            'error': 'Não encontrado',
            'message': 'O recurso solicitado não foi encontrado'
        }), 404
    
    @app.errorhandler(405)
    def handle_method_not_allowed(error):
        return jsonify({
            'error': 'Método não permitido',
            'message': 'O método HTTP não é permitido para este endpoint'
        }), 405
    
    @app.errorhandler(422)
    def handle_unprocessable(error):
        return jsonify({
            'error': 'Dados inválidos',
            'message': str(error.description) if hasattr(error, 'description') else 'Unprocessable entity'
        }), 422
    
    @app.errorhandler(429)
    def handle_rate_limit(error):
        return jsonify({
            'error': 'Limite de requisições excedido',
            'message': 'Muitas requisições. Tente novamente mais tarde.'
        }), 429
    
    @app.errorhandler(500)
    def handle_internal_error(error):
        app.logger.error(f"Erro interno: {error}")
        return jsonify({
            'error': 'Erro interno do servidor',
            'message': 'Ocorreu um erro inesperado. Tente novamente mais tarde.'
        }), 500
    
    @app.errorhandler(Exception)
    def handle_generic_error(error):
        app.logger.error(f"Erro não tratado: {error}", exc_info=True)
        return jsonify({
            'error': 'Erro interno do servidor',
            'message': 'Ocorreu um erro inesperado'
        }), 500
