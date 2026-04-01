"""
Utilitários de validação de dados.
"""

from datetime import date, datetime
from typing import Optional, Tuple
from app.utils.errors import APIError


def validate_date_range(
    start_date: Optional[date], 
    end_date: Optional[date],
    allow_equal: bool = True
) -> Tuple[date, date]:
    """
    Valida um range de datas.
    
    Args:
        start_date: Data inicial
        end_date: Data final
        allow_equal: Se True, permite datas iguais
        
    Returns:
        Tupla (start_date, end_date) validadas
        
    Raises:
        APIError: Se as datas forem inválidas
    """
    if not start_date:
        raise APIError('Data inicial é obrigatória', 400)
    
    if not end_date:
        raise APIError('Data final é obrigatória', 400)
    
    if start_date > end_date:
        raise APIError('Data inicial não pode ser posterior à data final', 400)
    
    if not allow_equal and start_date == end_date:
        raise APIError('Data inicial e final não podem ser iguais', 400)
    
    return start_date, end_date


def validate_entry_content(content: Optional[str]) -> str:
    """
    Valida o conteúdo de uma entrada.
    
    Args:
        content: Conteúdo da entrada
        
    Returns:
        Conteúdo validado e limpo
        
    Raises:
        APIError: Se o conteúdo for inválido
    """
    if not content:
        raise APIError('Conteúdo da entrada é obrigatório', 400)
    
    content = content.strip()
    
    if len(content) < 3:
        raise APIError('Conteúdo muito curto (mínimo 3 caracteres)', 400)
    
    if len(content) > 10000:
        raise APIError('Conteúdo muito longo (máximo 10000 caracteres)', 400)
    
    return content


def validate_period_name(name: Optional[str]) -> str:
    """
    Valida o nome de um período.
    
    Args:
        name: Nome do período
        
    Returns:
        Nome validado e limpo
        
    Raises:
        APIError: Se o nome for inválido
    """
    if not name:
        raise APIError('Nome do período é obrigatório', 400)
    
    name = name.strip()
    
    if len(name) < 2:
        raise APIError('Nome do período muito curto (mínimo 2 caracteres)', 400)
    
    if len(name) > 255:
        raise APIError('Nome do período muito longo (máximo 255 caracteres)', 400)
    
    return name


def parse_date(date_str: Optional[str], field_name: str = 'data') -> Optional[date]:
    """
    Parseia uma string de data.
    
    Args:
        date_str: String no formato ISO (YYYY-MM-DD)
        field_name: Nome do campo para mensagens de erro
        
    Returns:
        Objeto date ou None
        
    Raises:
        APIError: Se a data for inválida
    """
    if not date_str:
        return None
    
    try:
        return datetime.fromisoformat(date_str.replace('Z', '+00:00')).date()
    except ValueError:
        raise APIError(f'{field_name} inválida. Use o formato YYYY-MM-DD', 400)


def validate_page_params(page: Optional[str], per_page: Optional[str]) -> Tuple[int, int]:
    """
    Valida parâmetros de paginação.
    
    Args:
        page: Número da página
        per_page: Itens por página
        
    Returns:
        Tupla (page, per_page) validados
    """
    try:
        page_num = int(page) if page else 1
    except ValueError:
        page_num = 1
    
    try:
        per_page_num = int(per_page) if per_page else 20
    except ValueError:
        per_page_num = 20
    
    # Limites
    page_num = max(1, page_num)
    per_page_num = max(1, min(100, per_page_num))
    
    return page_num, per_page_num
