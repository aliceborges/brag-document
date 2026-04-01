"""
Serviço de IA para processamento incremental de entradas.
Estratégia: processar apenas novas entradas, nunca reprocessar tudo.
"""

import json
import os
from typing import Dict, List, Optional, Any
from datetime import datetime
from dataclasses import dataclass


@dataclass
class AIProcessingResult:
    """Resultado do processamento de uma entrada pela IA"""
    summary: str
    classification: Dict[str, str]
    extracted_data: Dict[str, Any]
    related_projects: List[Dict[str, Any]]
    raw_response: Optional[str] = None


class AIService:
    """
    Serviço de IA para processamento de entradas do Brag Document.
    Suporta múltiplos providers: OpenAI, Anthropic, ou mock para desenvolvimento.
    """
    
    def __init__(self, provider: str = None, api_key: str = None):
        """
        Inicializa o serviço de IA.
        
        Args:
            provider: 'openai', 'anthropic', 'mock' ou None (usa env var AI_PROVIDER)
            api_key: Chave da API (opcional, usa env var se não fornecida)
        """
        self.provider = (provider or os.getenv('AI_PROVIDER', 'mock')).lower()
        self.api_key = api_key or os.getenv('AI_API_KEY')
        
        self._init_client()
    
    def _init_client(self):
        """Inicializa o cliente de IA baseado no provider"""
        if self.provider == 'openai':
            try:
                import openai
                self.client = openai.OpenAI(api_key=self.api_key)
                self.model = os.getenv('AI_MODEL', 'gpt-4o-mini')
            except ImportError:
                raise ImportError("Instale 'openai' para usar o provider OpenAI")
                
        elif self.provider == 'anthropic':
            try:
                import anthropic
                self.client = anthropic.Anthropic(api_key=self.api_key)
                self.model = os.getenv('AI_MODEL', 'claude-3-haiku-20240307')
            except ImportError:
                raise ImportError("Instale 'anthropic' para usar o provider Anthropic")
                
        elif self.provider == 'mock':
            self.client = None
            self.model = 'mock'
        else:
            raise ValueError(f"Provider não suportado: {self.provider}")
    
    def _build_system_prompt(self, projects: List[Dict] = None) -> str:
        """Constrói o prompt do sistema com contexto dos projetos"""
        
        base_prompt = """Você é um assistente especializado em analisar atividades profissionais e extrair insights valiosos para documentação de carreira.

Sua tarefa é analisar o texto de entrada do usuário e retornar um JSON estruturado com:

1. **summary**: Um resumo profissional curto (2-3 frases) destacando o valor da atividade
2. **classification**: Objeto com:
   - "type": tipo da atividade (projeto, manutencao, suporte, reuniao, estudo)
   - "impact": nível de impacto (baixo, medio, alto, critico)
3. **extracted_data**: Objeto com dados estruturados:
   - "technologies": lista de tecnologias mencionadas
   - "skills": lista de habilidades demonstradas
   - "achievements": lista de conquistas/resultados
   - "collaboration": indicação se houve colaboração em equipe (boolean)
   - "duration_hours": estimativa de duração em horas (número)
   - "mentioned_projects": lista de nomes de projetos mencionados
4. **related_projects**: IDs dos projetos relacionados (se houver)

Responda APENAS com o JSON válido, sem texto adicional."""

        if projects:
            projects_context = "\n\n## Contexto dos Projetos do Usuário\n\n"
            for proj in projects:
                projects_context += f"""Projeto: {proj['name']}
- ID: {proj['id']}
- Importância: {proj['importance_level']}
- Contexto de Negócio: {proj['business_context']}
- Tags: {', '.join(proj.get('tags', []))}

"""
            
            projects_context += """## Instruções de Uso dos Projetos

Ao analisar a atividade:
1. Identifique se algum projeto do contexto acima é mencionado
2. Se identificar, considere a IMPORTÂNCIA do projeto ao avaliar o impacto
3. Projetos CRÍTICOS ou HIGH devem ter impacto maior
4. Inclua o contexto de negócio no resumo quando relevante
5. Liste os IDs dos projetos relacionados em 'related_projects'

Exemplo: Se o usuário trabalhou em um projeto CRÍTICO para receita da empresa, 
o impacto deve ser 'critico' ou 'alto', e o resumo deve mencionar a relevância."""
            
            return base_prompt + projects_context
        
        return base_prompt
    
    def process_entry(self, content: str, projects: List[Dict] = None) -> AIProcessingResult:
        """
        Processa uma entrada de texto e retorna a classificação e extração de dados.
        
        Args:
            content: Texto da atividade do usuário
            projects: Lista de projetos do usuário para contexto
            
        Returns:
            AIProcessingResult com summary, classification, extracted_data e related_projects
        """
        if self.provider == 'mock':
            return self._mock_process(content, projects)
        
        try:
            response = self._call_ai_api(content, projects)
            return self._parse_response(response)
        except Exception as e:
            print(f"Erro na IA ({self.provider}): {e}. Usando mock.")
            return self._mock_process(content, projects)
    
    def _call_ai_api(self, content: str, projects: List[Dict] = None) -> str:
        """Chama a API de IA baseada no provider"""
        if self.provider == 'openai':
            return self._call_openai(content, projects)
        elif self.provider == 'anthropic':
            return self._call_anthropic(content, projects)
        else:
            raise ValueError(f"Provider não implementado: {self.provider}")
    
    def _call_openai(self, content: str, projects: List[Dict] = None) -> str:
        """Chama API da OpenAI"""
        system_prompt = self._build_system_prompt(projects)
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": content}
            ],
            temperature=0.3,
            max_tokens=1500
        )
        return response.choices[0].message.content
    
    def _call_anthropic(self, content: str, projects: List[Dict] = None) -> str:
        """Chama API da Anthropic"""
        system_prompt = self._build_system_prompt(projects)
        
        response = self.client.messages.create(
            model=self.model,
            max_tokens=1500,
            temperature=0.3,
            system=system_prompt,
            messages=[
                {"role": "user", "content": content}
            ]
        )
        return response.content[0].text
    
    def _parse_response(self, response: str) -> AIProcessingResult:
        """Parseia a resposta da IA"""
        try:
            # Tenta extrair JSON da resposta
            response = response.strip()
            if response.startswith('```json'):
                response = response[7:]
            if response.startswith('```'):
                response = response[3:]
            if response.endswith('```'):
                response = response[:-3]
            
            data = json.loads(response.strip())
            
            return AIProcessingResult(
                summary=data.get('summary', ''),
                classification=data.get('classification', {}),
                extracted_data=data.get('extracted_data', {}),
                related_projects=data.get('related_projects', []),
                raw_response=response
            )
        except json.JSONDecodeError as e:
            raise ValueError(f"Resposta da IA não é JSON válido: {e}")
    
    def _mock_process(self, content: str, projects: List[Dict] = None) -> AIProcessingResult:
        """
        Processamento mock para desenvolvimento/testes.
        Usa heurísticas simples para simular a IA.
        """
        content_lower = content.lower()
        
        # Identificar projetos mencionados
        mentioned_projects = []
        if projects:
            for proj in projects:
                proj_name_lower = proj['name'].lower()
                # Verifica se o nome do projeto ou partes dele aparecem no conteúdo
                if proj_name_lower in content_lower or any(
                    word in content_lower for word in proj_name_lower.split()
                ):
                    mentioned_projects.append({
                        'id': proj['id'],
                        'name': proj['name'],
                        'importance': proj['importance_level']
                    })
        
        # Heurística para tipo
        if any(word in content_lower for word in ['projeto', 'desenvolvi', 'implementei', 'criei', 'construi']):
            activity_type = 'projeto'
        elif any(word in content_lower for word in ['bug', 'fix', 'corrigir', 'correcao', 'hotfix']):
            activity_type = 'manutencao'
        elif any(word in content_lower for word in ['suporte', 'ajudei', 'atendi', 'ticket', 'chamado']):
            activity_type = 'suporte'
        elif any(word in content_lower for word in ['reuniao', 'meeting', 'discutimos', 'alinhamento', 'sync']):
            activity_type = 'reuniao'
        elif any(word in content_lower for word in ['estudei', 'aprendi', 'curso', 'treinamento', 'certificacao']):
            activity_type = 'estudo'
        else:
            activity_type = 'projeto'
        
        # Heurística para impacto - considera importância dos projetos mencionados
        high_impact_words = ['lancamento', 'producao', 'cliente', 'receita', 'performance', 'escala', 'migracao', 'refatoracao']
        critical_impact_words = ['critico', 'urgente', 'bloqueante', 'incidente', 'outage']
        
        # Verifica se mencionou projetos críticos
        has_critical_project = any(p['importance'] == 'critical' for p in mentioned_projects)
        has_high_project = any(p['importance'] == 'high' for p in mentioned_projects)
        
        if has_critical_project or any(word in content_lower for word in critical_impact_words):
            impact = 'critico'
        elif has_high_project or any(word in content_lower for word in high_impact_words):
            impact = 'alto'
        elif any(word in content_lower for word in ['melhoria', 'feature', 'funcionalidade', 'integracao', 'deploy']):
            impact = 'medio'
        else:
            impact = 'baixo'
        
        # Extrair tecnologias
        tech_keywords = [
            'python', 'javascript', 'typescript', 'react', 'vue', 'angular', 'node', 'flask', 
            'django', 'fastapi', 'sql', 'postgresql', 'mysql', 'mongodb', 'docker', 'kubernetes',
            'aws', 'azure', 'gcp', 'terraform', 'ci/cd', 'git', 'github', 'gitlab',
            'redis', 'kafka', 'rabbitmq', 'elasticsearch', 'nginx', 'linux'
        ]
        technologies = [tech for tech in tech_keywords if tech in content_lower]
        
        # Gerar resumo enriquecido com contexto dos projetos
        summary_parts = [f"Atividade de {activity_type} com impacto {impact}."]
        
        if mentioned_projects:
            proj_names = [p['name'] for p in mentioned_projects]
            summary_parts.append(f"Relacionada ao(s) projeto(s): {', '.join(proj_names)}.")
            
            # Adiciona contexto de negócio dos projetos críticos/high
            critical_high_projects = [p for p in mentioned_projects if p['importance'] in ['critical', 'high']]
            if critical_high_projects:
                summary_parts.append("Trabalho em projeto de alta importância estratégica para o negócio.")
        
        if technologies:
            summary_parts.append(f"Utilizou tecnologias: {', '.join(technologies)}.")
        
        summary = " ".join(summary_parts)
        
        return AIProcessingResult(
            summary=summary,
            classification={
                'type': activity_type,
                'impact': impact
            },
            extracted_data={
                'technologies': technologies,
                'skills': [],
                'achievements': [],
                'collaboration': any(word in content_lower for word in ['equipe', 'time', 'colaboracao', 'junto', 'pair']),
                'duration_hours': None,
                'mentioned_projects': [p['name'] for p in mentioned_projects]
            },
            related_projects=mentioned_projects
        )
    
    def aggregate_metrics(self, processed_entries: List[Any]) -> Dict[str, Any]:
        """
        Agrega métricas de múltiplas entradas processadas.
        
        Args:
            processed_entries: Lista de AIProcessedEntry
            
        Returns:
            Dict com métricas agregadas
        """
        total = len(processed_entries)
        
        # Contagem por tipo
        by_type = {}
        by_impact = {}
        all_technologies = set()
        all_skills = set()
        all_projects = set()
        high_impact_count = 0
        critical_count = 0
        
        for entry in processed_entries:
            # Por tipo
            activity_type = entry.classification.get('type', 'unknown')
            by_type[activity_type] = by_type.get(activity_type, 0) + 1
            
            # Por impacto
            impact = entry.classification.get('impact', 'unknown')
            by_impact[impact] = by_impact.get(impact, 0) + 1
            
            if impact == 'alto':
                high_impact_count += 1
            if impact == 'critico':
                critical_count += 1
            
            # Tecnologias
            techs = entry.extracted_data.get('technologies', [])
            all_technologies.update(techs)
            
            # Skills
            skills = entry.extracted_data.get('skills', [])
            all_skills.update(skills)
            
            # Projetos
            projects = entry.extracted_data.get('mentioned_projects', [])
            all_projects.update(projects)
        
        return {
            'total_entries': total,
            'activities_by_type': by_type,
            'activities_by_impact': by_impact,
            'high_impact_count': high_impact_count,
            'critical_count': critical_count,
            'high_impact_percentage': round((high_impact_count / total * 100), 2) if total > 0 else 0,
            'technologies_used': list(all_technologies),
            'skills_demonstrated': list(all_skills),
            'projects_worked': list(all_projects)
        }
    
    def generate_monthly_summary(self, processed_entries: List[Any], month: int, year: int, projects: List[Dict] = None) -> str:
        """
        Gera um resumo mensal das atividades.
        
        Args:
            processed_entries: Lista de AIProcessedEntry do mês
            month: Mês (1-12)
            year: Ano
            projects: Lista de projetos para contexto
            
        Returns:
            Texto do resumo mensal
        """
        if not processed_entries:
            return f"Nenhuma atividade registrada em {month:02d}/{year}."
        
        metrics = self.aggregate_metrics(processed_entries)
        
        summary_parts = [
            f"## Resumo de {month:02d}/{year}",
            "",
            f"**Total de atividades:** {metrics['total_entries']}",
            "",
            "**Distribuição por tipo:**"
        ]
        
        for activity_type, count in sorted(metrics['activities_by_type'].items(), key=lambda x: -x[1]):
            summary_parts.append(f"- {activity_type.capitalize()}: {count}")
        
        summary_parts.extend([
            "",
            f"**Atividades de alto impacto:** {metrics['high_impact_count']} ({metrics['high_impact_percentage']}%)",
        ])
        
        if metrics['critical_count'] > 0:
            summary_parts.append(f"**Atividades críticas:** {metrics['critical_count']}")
        
        if metrics['technologies_used']:
            summary_parts.extend([
                "",
                f"**Tecnologias utilizadas:** {', '.join(metrics['technologies_used'][:10])}"
            ])
        
        if metrics['projects_worked']:
            summary_parts.extend([
                "",
                f"**Projetos trabalhados:** {', '.join(metrics['projects_worked'][:5])}"
            ])
        
        return "\n".join(summary_parts)
    
    def generate_final_summary(self, all_processed_entries: List[Any], period_name: str, projects: List[Dict] = None) -> str:
        """
        Gera o relatório final profissional do período.
        
        Args:
            all_processed_entries: Lista de todas as AIProcessedEntry do período
            period_name: Nome do período
            projects: Lista de projetos para contexto
            
        Returns:
            Texto do relatório final em formato profissional
        """
        if not all_processed_entries:
            return f"## Relatório Final - {period_name}\n\nNenhuma atividade registrada neste período."
        
        metrics = self.aggregate_metrics(all_processed_entries)
        
        # Agrupar por tipo para destacar
        by_type = metrics['activities_by_type']
        
        report_parts = [
            f"# Brag Document - {period_name}",
            "",
            "## Resumo Executivo",
            "",
            f"Durante o período de **{period_name}**, registrei **{metrics['total_entries']} atividades** profissionais, "
            f"com ênfase em entregas de valor e desenvolvimento contínuo.",
            "",
            "## Principais Contribuições",
            ""
        ]
        
        # Destacar tipos de atividade
        if by_type.get('projeto', 0) > 0:
            report_parts.append(f"- **Projetos:** {by_type['projeto']} entregas de projetos")
        if by_type.get('manutencao', 0) > 0:
            report_parts.append(f"- **Manutenção:** {by_type['manutencao']} atividades de manutenção e correções")
        if by_type.get('suporte', 0) > 0:
            report_parts.append(f"- **Suporte:** {by_type['suporte']} atendimentos de suporte")
        if by_type.get('reuniao', 0) > 0:
            report_parts.append(f"- **Reuniões:** {by_type['reuniao']} reuniões e alinhamentos")
        if by_type.get('estudo', 0) > 0:
            report_parts.append(f"- **Desenvolvimento Pessoal:** {by_type['estudo']} atividades de estudo e capacitação")
        
        report_parts.extend([
            "",
            "## Impacto",
            "",
            f"- **Atividades de alto impacto:** {metrics['high_impact_count']} ({metrics['high_impact_percentage']}% do total)",
        ])
        
        if metrics['critical_count'] > 0:
            report_parts.append(f"- **Atividades críticas:** {metrics['critical_count']}")
        
        report_parts.extend([
            f"- **Atividades de médio impacto:** {metrics['activities_by_impact'].get('medio', 0)}",
            f"- **Atividades de baixo impacto:** {metrics['activities_by_impact'].get('baixo', 0)}",
        ])
        
        # Seção de Projetos
        if projects and len(projects) > 0:
            report_parts.extend([
                "",
                "## Projetos e Contexto de Negócio",
                "",
                "Durante este período, trabalhei nos seguintes projetos:",
                ""
            ])
            
            for proj in sorted(projects, key=lambda p: {'critical': 4, 'high': 3, 'medium': 2, 'low': 1}.get(p.get('importance_level', 'medium'), 2), reverse=True):
                importance_labels = {
                    'critical': '🔴 Crítico',
                    'high': '🟠 Alto',
                    'medium': '🟡 Médio',
                    'low': '🟢 Baixo'
                }
                importance = importance_labels.get(proj.get('importance_level', 'medium'), 'Médio')
                
                report_parts.append(f"### {proj['name']} ({importance})")
                report_parts.append(f"{proj.get('business_context', 'Sem contexto definido')}")
                report_parts.append("")
        
        if metrics['technologies_used']:
            report_parts.extend([
                "",
                "## Stack Tecnológico",
                "",
                f"**Tecnologias utilizadas:** {', '.join(sorted(metrics['technologies_used']))}"
            ])
        
        report_parts.extend([
            "",
            "## Conclusão",
            "",
            "Período marcado por entregas consistentes e foco em resultados. "
            "O registro detalhado das atividades demonstra comprometimento "
            "com a transparência e o desenvolvimento profissional contínuo."
        ])
        
        return "\n".join(report_parts)
