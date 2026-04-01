"""
Serviço de métricas para cálculo e cache de estatísticas.
Utiliza MetricsSnapshot para evitar recálculos pesados.
"""

from typing import Dict, List, Any, Optional
from datetime import date, datetime
from app import db
from app.models import DailyEntry, AIProcessedEntry, MetricsSnapshot, Period
from app.services.ai_service import AIService


class MetricsService:
    """
    Serviço responsável por calcular e cachear métricas do período.
    Implementa estratégia de processamento incremental.
    """
    
    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai_service = ai_service or AIService()
    
    def get_or_create_metrics(
        self, 
        period_id: int, 
        reference_date: date = None,
        force_recalculate: bool = False
    ) -> MetricsSnapshot:
        """
        Obtém métricas do cache ou calcula novas se necessário.
        
        Args:
            period_id: ID do período
            reference_date: Data de referência (default: hoje)
            force_recalculate: Força recálculo mesmo se existir cache
            
        Returns:
            MetricsSnapshot com as métricas
        """
        if reference_date is None:
            reference_date = date.today()
        
        # Buscar cache existente
        if not force_recalculate:
            cached = MetricsSnapshot.query.filter_by(
                period_id=period_id,
                reference_date=reference_date
            ).first()
            
            if cached:
                return cached
        
        # Calcular novas métricas
        return self._calculate_and_save(period_id, reference_date)
    
    def _calculate_and_save(self, period_id: int, reference_date: date) -> MetricsSnapshot:
        """
        Calcula métricas a partir das entradas processadas e salva no cache.
        
        Args:
            period_id: ID do período
            reference_date: Data de referência
            
        Returns:
            MetricsSnapshot salvo
        """
        # Buscar todas as entradas processadas do período até a data de referência
        processed_entries = (
            db.session.query(AIProcessedEntry)
            .join(DailyEntry)
            .filter(
                DailyEntry.period_id == period_id,
                DailyEntry.date <= reference_date
            )
            .all()
        )
        
        # Calcular métricas usando o serviço de IA
        metrics_data = self.ai_service.aggregate_metrics(processed_entries)
        
        # Buscar ou criar snapshot
        snapshot = MetricsSnapshot.query.filter_by(
            period_id=period_id,
            reference_date=reference_date
        ).first()
        
        if snapshot:
            snapshot.data = metrics_data
            snapshot.updated_at = datetime.utcnow()
        else:
            snapshot = MetricsSnapshot(
                period_id=period_id,
                reference_date=reference_date,
                data=metrics_data
            )
            db.session.add(snapshot)
        
        db.session.commit()
        
        return snapshot
    
    def update_metrics_for_entry(self, entry_id: int) -> None:
        """
        Atualiza métricas quando uma nova entrada é adicionada/processada.
        Invalida caches futuros para forçar recálculo.
        
        Args:
            entry_id: ID da entrada que foi modificada
        """
        entry = DailyEntry.query.get(entry_id)
        if not entry:
            return
        
        # Invalidar caches futuros (datas >= entry.date)
        MetricsSnapshot.query.filter(
            MetricsSnapshot.period_id == entry.period_id,
            MetricsSnapshot.reference_date >= entry.date
        ).delete(synchronize_session=False)
        
        db.session.commit()
        
        # Recalcular métricas para a data da entrada
        self._calculate_and_save(entry.period_id, entry.date)
    
    def get_metrics_for_date_range(
        self, 
        period_id: int, 
        start_date: date, 
        end_date: date
    ) -> List[Dict[str, Any]]:
        """
        Obtém métricas para um range de datas.
        
        Args:
            period_id: ID do período
            start_date: Data inicial
            end_date: Data final
            
        Returns:
            Lista de métricas por data
        """
        snapshots = MetricsSnapshot.query.filter(
            MetricsSnapshot.period_id == period_id,
            MetricsSnapshot.reference_date >= start_date,
            MetricsSnapshot.reference_date <= end_date
        ).order_by(MetricsSnapshot.reference_date).all()
        
        return [s.to_dict() for s in snapshots]
    
    def get_monthly_breakdown(self, period_id: int, year: int) -> List[Dict[str, Any]]:
        """
        Obtém breakdown mensal de métricas para um ano específico.
        
        Args:
            period_id: ID do período
            year: Ano para análise
            
        Returns:
            Lista de métricas por mês
        """
        monthly_data = []
        
        for month in range(1, 13):
            # Último dia do mês
            if month == 12:
                last_day = date(year, 12, 31)
            else:
                last_day = date(year, month + 1, 1) - __import__('datetime').timedelta(days=1)
            
            # Buscar ou calcular métricas
            snapshot = self.get_or_create_metrics(period_id, last_day)
            
            monthly_data.append({
                'month': month,
                'year': year,
                'metrics': snapshot.data
            })
        
        return monthly_data
    
    def get_comparison_with_previous(
        self, 
        period_id: int, 
        current_date: date
    ) -> Dict[str, Any]:
        """
        Compara métricas atuais com período anterior.
        
        Args:
            period_id: ID do período
            current_date: Data atual de referência
            
        Returns:
            Dict com comparação
        """
        # Métricas atuais
        current = self.get_or_create_metrics(period_id, current_date)
        
        # Métricas do mês anterior
        from datetime import timedelta
        prev_date = current_date - timedelta(days=30)
        previous = self.get_or_create_metrics(period_id, prev_date)
        
        current_data = current.data
        previous_data = previous.data
        
        return {
            'current_date': current_date.isoformat(),
            'previous_date': prev_date.isoformat(),
            'current': current_data,
            'previous': previous_data,
            'comparison': {
                'total_entries_change': current_data.get('total_entries', 0) - previous_data.get('total_entries', 0),
                'high_impact_change': current_data.get('high_impact_count', 0) - previous_data.get('high_impact_count', 0)
            }
        }
    
    def get_dashboard_summary(self, period_id: int) -> Dict[str, Any]:
        """
        Obtém resumo consolidado para o dashboard.
        
        Args:
            period_id: ID do período
            
        Returns:
            Dict com resumo do dashboard
        """
        today = date.today()
        metrics = self.get_or_create_metrics(period_id, today)
        
        period = Period.query.get(period_id)
        
        # Contar entradas não processadas
        unprocessed_count = (
            db.session.query(DailyEntry)
            .filter(
                DailyEntry.period_id == period_id,
                ~DailyEntry.ai_processed.has()
            )
            .count()
        )
        
        return {
            'period': period.to_dict() if period else None,
            'metrics': metrics.data,
            'unprocessed_entries': unprocessed_count,
            'last_updated': metrics.updated_at.isoformat() if metrics.updated_at else None
        }
