"""
Serviço de agendamento para processamento automático de entradas e agregações.
Suporta APScheduler (padrão) ou Celery (para escalabilidade).
"""

import os
from typing import Callable, Optional
from datetime import datetime, date
from flask import Flask


class SchedulerService:
    """
    Serviço de agendamento para tarefas automáticas do Brag Document.
    
    Tarefas configuráveis:
    - processamento automático diário de entradas
    - agregação mensal de métricas
    - geração de relatórios periódicos
    """
    
    def __init__(self, app: Optional[Flask] = None):
        self.app = app
        self.scheduler = None
        self._jobs = {}
        
        if app:
            self.init_app(app)
    
    def init_app(self, app: Flask):
        """Inicializa o serviço com a aplicação Flask"""
        self.app = app
        
        # Verificar se agendamento está habilitado
        if not app.config.get('SCHEDULER_ENABLED', False):
            app.logger.info("Agendador desabilitado via configuração")
            return
        
        # Escolher implementação baseada na configuração
        scheduler_type = app.config.get('SCHEDULER_TYPE', 'apscheduler').lower()
        
        if scheduler_type == 'apscheduler':
            self._init_apscheduler()
        elif scheduler_type == 'celery':
            self._init_celery()
        else:
            app.logger.warning(f"Tipo de agendador desconhecido: {scheduler_type}")
    
    def _init_apscheduler(self):
        """Inicializa APScheduler"""
        try:
            from apscheduler.schedulers.background import BackgroundScheduler
            from apscheduler.triggers.cron import CronTrigger
            
            self.scheduler = BackgroundScheduler()
            
            # Configurar timezone
            timezone = self.app.config.get('SCHEDULER_TIMEZONE', 'UTC')
            
            # Job: Processamento diário de entradas (2 AM)
            if self.app.config.get('SCHEDULER_DAILY_PROCESSING', True):
                self.scheduler.add_job(
                    func=self._run_daily_processing,
                    trigger=CronTrigger(hour=2, minute=0, timezone=timezone),
                    id='daily_processing',
                    name='Processamento Diário de Entradas',
                    replace_existing=True
                )
                self.app.logger.info("Job de processamento diário agendado para 02:00")
            
            # Job: Agregação mensal (1º dia do mês, 3 AM)
            if self.app.config.get('SCHEDULER_MONTHLY_AGGREGATION', True):
                self.scheduler.add_job(
                    func=self._run_monthly_aggregation,
                    trigger=CronTrigger(day=1, hour=3, minute=0, timezone=timezone),
                    id='monthly_aggregation',
                    name='Agregação Mensal de Métricas',
                    replace_existing=True
                )
                self.app.logger.info("Job de agregação mensal agendado para 1º dia às 03:00")
            
            # Job: Limpeza de caches antigos (domingo, 4 AM)
            if self.app.config.get('SCHEDULER_CLEANUP', True):
                self.scheduler.add_job(
                    func=self._run_cleanup,
                    trigger=CronTrigger(day_of_week='sun', hour=4, minute=0, timezone=timezone),
                    id='weekly_cleanup',
                    name='Limpeza de Caches Antigos',
                    replace_existing=True
                )
                self.app.logger.info("Job de limpeza agendado para domingos às 04:00")
            
            self.scheduler.start()
            self.app.logger.info("APScheduler iniciado com sucesso")
            
        except ImportError:
            self.app.logger.error("APScheduler não instalado. Instale com: pip install apscheduler")
        except Exception as e:
            self.app.logger.error(f"Erro ao iniciar APScheduler: {e}")
    
    def _init_celery(self):
        """Inicializa Celery (para escalabilidade futura)"""
        self.app.logger.info("Celery configurado (implementação futura)")
        # Implementação futura quando necessário
        pass
    
    def _run_daily_processing(self):
        """Executa processamento diário de entradas pendentes"""
        with self.app.app_context():
            try:
                self.app.logger.info("Iniciando processamento diário de entradas...")
                
                from app.models import DailyEntry, AIProcessedEntry
                from app.services.ai_service import AIService
                from app import db
                
                ai_service = AIService()
                
                # Buscar entradas não processadas
                unprocessed = (
                    db.session.query(DailyEntry)
                    .filter(~DailyEntry.ai_processed.has())
                    .all()
                )
                
                processed_count = 0
                for entry in unprocessed:
                    try:
                        # Processar com IA
                        result = ai_service.process_entry(entry.content)
                        
                        # Salvar resultado
                        processed = AIProcessedEntry(
                            entry_id=entry.id,
                            classification=result.classification,
                            extracted_data=result.extracted_data,
                            summary=result.summary
                        )
                        db.session.add(processed)
                        processed_count += 1
                        
                    except Exception as e:
                        self.app.logger.error(f"Erro ao processar entrada {entry.id}: {e}")
                        continue
                
                db.session.commit()
                self.app.logger.info(f"Processamento diário concluído. {processed_count} entradas processadas.")
                
            except Exception as e:
                self.app.logger.error(f"Erro no processamento diário: {e}")
                db.session.rollback()
    
    def _run_monthly_aggregation(self):
        """Executa agregação mensal de métricas"""
        with self.app.app_context():
            try:
                self.app.logger.info("Iniciando agregação mensal...")
                
                from app.models import Period, AIAnalysis
                from app.services.ai_service import AIService
                from app import db
                
                ai_service = AIService()
                today = date.today()
                
                # Buscar todos os períodos ativos
                periods = Period.query.filter(
                    Period.start_date <= today,
                    Period.end_date >= today
                ).all()
                
                for period in periods:
                    try:
                        # Buscar entradas processadas do mês
                        from app.models import DailyEntry, AIProcessedEntry
                        
                        month_start = today.replace(day=1)
                        processed_entries = (
                            db.session.query(AIProcessedEntry)
                            .join(DailyEntry)
                            .filter(
                                DailyEntry.period_id == period.id,
                                DailyEntry.date >= month_start,
                                DailyEntry.date <= today
                            )
                            .all()
                        )
                        
                        if not processed_entries:
                            continue
                        
                        # Gerar resumo mensal
                        summary = ai_service.generate_monthly_summary(
                            processed_entries,
                            today.month,
                            today.year
                        )
                        
                        # Salvar ou atualizar análise
                        analysis = AIAnalysis.query.filter_by(
                            period_id=period.id,
                            type='monthly',
                            reference_date=month_start
                        ).first()
                        
                        metrics = ai_service.aggregate_metrics(processed_entries)
                        
                        if analysis:
                            analysis.summary = summary
                            analysis.structured_data = metrics
                        else:
                            analysis = AIAnalysis(
                                period_id=period.id,
                                type='monthly',
                                reference_date=month_start,
                                summary=summary,
                                structured_data=metrics
                            )
                            db.session.add(analysis)
                        
                        self.app.logger.info(f"Agregação mensal concluída para período {period.id}")
                        
                    except Exception as e:
                        self.app.logger.error(f"Erro na agregação do período {period.id}: {e}")
                        continue
                
                db.session.commit()
                self.app.logger.info("Agregação mensal concluída para todos os períodos.")
                
            except Exception as e:
                self.app.logger.error(f"Erro na agregação mensal: {e}")
                db.session.rollback()
    
    def _run_cleanup(self):
        """Limpa caches antigos para economizar espaço"""
        with self.app.app_context():
            try:
                self.app.logger.info("Iniciando limpeza de caches...")
                
                from app.models import MetricsSnapshot
                from datetime import timedelta
                from app import db
                
                # Manter apenas últimos 90 dias de snapshots diários
                cutoff_date = date.today() - timedelta(days=90)
                
                # Para datas antigas, manter apenas último dia de cada mês
                old_snapshots = MetricsSnapshot.query.filter(
                    MetricsSnapshot.reference_date < cutoff_date
                ).all()
                
                deleted_count = 0
                for snapshot in old_snapshots:
                    # Verificar se é último dia do mês
                    last_day_of_month = (snapshot.reference_date.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
                    
                    if snapshot.reference_date != last_day_of_month:
                        db.session.delete(snapshot)
                        deleted_count += 1
                
                db.session.commit()
                self.app.logger.info(f"Limpeza concluída. {deleted_count} snapshots antigos removidos.")
                
            except Exception as e:
                self.app.logger.error(f"Erro na limpeza: {e}")
                db.session.rollback()
    
    def shutdown(self):
        """Desliga o agendador de forma segura"""
        if self.scheduler:
            self.scheduler.shutdown()
            self.app.logger.info("Agendador desligado")
    
    def add_job(self, job_id: str, func: Callable, trigger, **kwargs):
        """Adiciona um job personalizado ao agendador"""
        if not self.scheduler:
            raise RuntimeError("Agendador não inicializado")
        
        self.scheduler.add_job(
            func=func,
            trigger=trigger,
            id=job_id,
            replace_existing=True,
            **kwargs
        )
        self._jobs[job_id] = {'func': func, 'trigger': trigger, 'kwargs': kwargs}
    
    def remove_job(self, job_id: str):
        """Remove um job do agendador"""
        if self.scheduler:
            self.scheduler.remove_job(job_id)
            self._jobs.pop(job_id, None)
