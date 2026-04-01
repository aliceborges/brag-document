import { useState } from 'react'
import { usePeriodContext } from '../contexts/PeriodContext'
import { useInsights, useAnalysis, useGenerateMonthly } from '../hooks/useAI'
import { useMetricsByType } from '../hooks/useMetrics'
import { 
  BarChart3, 
  PieChart, 
  Activity, 
  Zap, 
  RefreshCw,
  Sparkles,
  AlertCircle
} from 'lucide-react'

function Analysis() {
  const { selectedPeriod } = usePeriodContext()
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  
  const { data: insights, isLoading: isLoadingInsights } = useInsights(selectedPeriod?.id)
  const { data: metricsByType } = useMetricsByType(selectedPeriod?.id)
  const { data: monthlyAnalysis } = useAnalysis(selectedPeriod?.id, 'monthly')
  const generateMonthly = useGenerateMonthly()
  
  const handleGenerateMonthly = async () => {
    if (!selectedPeriod) return
    await generateMonthly.mutateAsync({
      periodId: selectedPeriod.id,
      data: { month: selectedMonth, year: selectedYear }
    })
  }
  
  const byType = metricsByType?.by_type || {}
  const byImpact = metricsByType?.by_impact || {}
  
  // Cores para o gráfico
  const typeColors = {
    projeto: 'bg-blue-500',
    manutencao: 'bg-orange-500',
    suporte: 'bg-purple-500',
    reuniao: 'bg-yellow-500',
    estudo: 'bg-green-500',
  }
  
  const typeLabels = {
    projeto: 'Projeto',
    manutencao: 'Manutenção',
    suporte: 'Suporte',
    reuniao: 'Reunião',
    estudo: 'Estudo',
  }
  
  const totalByType = Object.values(byType).reduce((acc, curr) => acc + (curr.count || 0), 0)
  
  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div>
        <h1 className="heading-1">Análises</h1>
        <p className="text-body mt-1">
          Insights e métricas do seu período
        </p>
      </div>
      
      {/* Insights */}
      {insights?.insights && (
        <div className="space-y-2">
          {insights.insights.map((insight, idx) => (
            <div 
              key={idx}
              className={`flex items-center gap-3 p-4 rounded-lg ${
                insight.type === 'success' ? 'bg-green-500/10 text-green-500' :
                insight.type === 'warning' ? 'bg-yellow-500/10 text-yellow-500' :
                'bg-blue-500/10 text-blue-500'
              }`}
            >
              {insight.type === 'success' ? <Zap className="w-5 h-5 flex-shrink-0" /> :
               insight.type === 'warning' ? <AlertCircle className="w-5 h-5 flex-shrink-0" /> :
               <Sparkles className="w-5 h-5 flex-shrink-0" />}
              <p className="text-sm">{insight.message}</p>
            </div>
          ))}
        </div>
      )}
      
      {/* Distribution by Type */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <PieChart className="w-5 h-5 text-accent" />
          <h3 className="heading-3">Distribuição por tipo</h3>
        </div>
        
        {Object.keys(byType).length === 0 ? (
          <p className="text-foreground-secondary text-center py-8">
            Nenhum dado disponível ainda
          </p>
        ) : (
          <div className="space-y-4">
            {Object.entries(byType).map(([type, data]) => {
              const percentage = totalByType > 0 ? (data.count / totalByType) * 100 : 0
              return (
                <div key={type}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-foreground">
                      {typeLabels[type] || type}
                    </span>
                    <span className="text-sm text-foreground-secondary">
                      {data.count} ({percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2 bg-background-tertiary rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${typeColors[type] || 'bg-gray-500'} rounded-full transition-all duration-500`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
      
      {/* Impact Distribution */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-primary" />
          <h3 className="heading-3">Distribuição por impacto</h3>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-green-500/10 rounded-lg">
            <p className="text-2xl font-bold text-green-500">{byImpact.alto || 0}</p>
            <p className="text-xs text-foreground-secondary">Alto impacto</p>
          </div>
          <div className="text-center p-4 bg-yellow-500/10 rounded-lg">
            <p className="text-2xl font-bold text-yellow-500">{byImpact.medio || 0}</p>
            <p className="text-xs text-foreground-secondary">Médio impacto</p>
          </div>
          <div className="text-center p-4 bg-gray-500/10 rounded-lg">
            <p className="text-2xl font-bold text-foreground-tertiary">{byImpact.baixo || 0}</p>
            <p className="text-xs text-foreground-secondary">Baixo impacto</p>
          </div>
        </div>
      </div>
      
      {/* Monthly Analysis Generator */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h3 className="heading-3">Análise mensal</h3>
        </div>
        
        <div className="flex flex-wrap gap-3 mb-4">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="input w-auto"
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(2024, i).toLocaleString('pt-BR', { month: 'long' })}
              </option>
            ))}
          </select>
          
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="input w-auto"
          >
            {[2024, 2025, 2026, 2027].map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          
          <button
            onClick={handleGenerateMonthly}
            disabled={!selectedPeriod || generateMonthly.isLoading}
            className="btn-primary"
          >
            {generateMonthly.isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Gerar análise
              </>
            )}
          </button>
        </div>
        
        {monthlyAnalysis?.analyses?.[0] && (
          <div className="p-4 bg-background-tertiary/50 rounded-lg">
            <p className="text-sm text-foreground-secondary whitespace-pre-line">
              {monthlyAnalysis.analyses[0].summary}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Analysis
