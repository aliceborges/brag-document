import { usePeriodContext } from '../contexts/PeriodContext'
import { useDashboard, useGlobalMetrics } from '../hooks/useMetrics'
import { useInsights } from '../hooks/useAI'
import { useEntries } from '../hooks/useEntries'
import QuickEntry from '../components/QuickEntry'
import StatCard from '../components/StatCard'
import EntryCard from '../components/EntryCard'
import { 
  Activity, 
  TrendingUp, 
  Zap, 
  Calendar,
  AlertCircle,
  CheckCircle,
  Sparkles,
  RefreshCw
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'

function Dashboard() {
  const queryClient = useQueryClient()
  const { selectedPeriod, isLoading: isLoadingPeriods } = usePeriodContext()
  
  const { data: dashboard, isLoading: isLoadingDashboard, refetch: refetchDashboard } = useDashboard(selectedPeriod?.id)
  const { data: insights, refetch: refetchInsights } = useInsights(selectedPeriod?.id)
  const { data: globalMetrics } = useGlobalMetrics()
  const { data: recentEntries, refetch: refetchEntries } = useEntries({ 
    period_id: selectedPeriod?.id,
    per_page: 5 
  })
  
  const isLoading = isLoadingPeriods || isLoadingDashboard
  const metrics = dashboard?.metrics || {}
  
  const handleRefresh = async () => {
    await Promise.all([
      refetchDashboard(),
      refetchInsights(),
      refetchEntries(),
      queryClient.invalidateQueries(['entries']),
      queryClient.invalidateQueries(['metrics']),
    ])
  }
  
  if (!selectedPeriod && !isLoadingPeriods) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 rounded-2xl bg-primary-muted flex items-center justify-center mb-6">
          <Calendar className="w-10 h-10 text-primary" />
        </div>
        <h2 className="heading-2 mb-2">Nenhum período criado</h2>
        <p className="text-body mb-6 max-w-md">
          Crie seu primeiro período de acompanhamento para começar a registrar suas atividades profissionais.
        </p>
        <Link to="/periods" className="btn-primary">
          Criar período
        </Link>
      </div>
    )
  }
  
  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="heading-1">Dashboard</h1>
          <p className="text-body mt-1">
            {selectedPeriod?.name} • {metrics.total_entries || 0} registros
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRefresh}
            disabled={isLoading}
            className="btn-secondary"
            title="Atualizar dados"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <Link to="/entry" className="btn-primary">
            <Activity className="w-4 h-4" />
            Novo registro
          </Link>
        </div>
      </div>
      
      {/* Insights */}
      {insights?.insights && insights.insights.length > 0 && (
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
              {insight.type === 'success' ? <CheckCircle className="w-5 h-5 flex-shrink-0" /> :
               insight.type === 'warning' ? <AlertCircle className="w-5 h-5 flex-shrink-0" /> :
               <Sparkles className="w-5 h-5 flex-shrink-0" />}
              <p className="text-sm">{insight.message}</p>
            </div>
          ))}
        </div>
      )}
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total de registros"
          value={metrics.total_entries || 0}
          subtitle="Atividades documentadas"
          icon={Activity}
          color="primary"
        />
        <StatCard
          title="Alto impacto"
          value={`${metrics.high_impact_percentage || 0}%`}
          subtitle={`${metrics.high_impact_count || 0} atividades`}
          icon={Zap}
          color="warning"
        />
        <StatCard
          title="Categorias"
          value={Object.keys(metrics.activities_by_type || {}).length}
          subtitle="Tipos de atividade"
          icon={TrendingUp}
          color="accent"
        />
        <StatCard
          title="Períodos"
          value={globalMetrics?.overview?.total_periods || 1}
          subtitle="Ativos no sistema"
          icon={Calendar}
          color="success"
        />
      </div>
      
      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Entry */}
        <div className="lg:col-span-1">
          <QuickEntry />
        </div>
        
        {/* Recent Entries */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="heading-3">Registros recentes</h2>
            <Link to="/timeline" className="text-sm text-primary hover:text-primary-hover">
              Ver todos
            </Link>
          </div>
          
          {recentEntries?.entries?.length > 0 ? (
            <div className="space-y-3">
              {recentEntries.entries.map((entry) => (
                <EntryCard key={entry.id} entry={entry} />
              ))}
            </div>
          ) : (
            <div className="card text-center py-12">
              <Activity className="w-12 h-12 text-foreground-tertiary mx-auto mb-4" />
              <p className="text-foreground-secondary">Nenhum registro ainda</p>
              <p className="text-sm text-foreground-tertiary mt-1">
                Comece documentando sua primeira atividade
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
