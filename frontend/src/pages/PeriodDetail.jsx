import { useParams, Link } from 'react-router-dom'
import { usePeriod, usePeriodTimeline } from '../hooks/usePeriods'
import { usePeriodMetrics } from '../hooks/useMetrics'
import EntryCard from '../components/EntryCard'
import StatCard from '../components/StatCard'
import { 
  ArrowLeft, 
  Activity, 
  Zap, 
  Clock,
  Calendar,
  BarChart3
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

function PeriodDetail() {
  const { id } = useParams()
  const { data: periodData, isLoading: isLoadingPeriod } = usePeriod(id)
  const { data: timelineData, isLoading: isLoadingTimeline } = usePeriodTimeline(id)
  const { data: metricsData } = usePeriodMetrics(id)
  
  const period = periodData?.period
  const entries = timelineData?.entries || []
  const metrics = metricsData?.metrics || {}
  
  const formatDate = (dateStr) => {
    try {
      return format(parseISO(dateStr), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
    } catch {
      return dateStr
    }
  }
  
  if (isLoadingPeriod) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-1/3"></div>
        <div className="skeleton h-4 w-1/4"></div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-24"></div>
          ))}
        </div>
      </div>
    )
  }
  
  if (!period) {
    return (
      <div className="text-center py-12">
        <p className="text-foreground-secondary">Período não encontrado</p>
        <Link to="/periods" className="btn-primary mt-4 inline-flex">
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Link>
      </div>
    )
  }
  
  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div>
        <Link 
          to="/periods" 
          className="text-sm text-foreground-tertiary hover:text-foreground flex items-center gap-1 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para períodos
        </Link>
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="heading-1">{period.name}</h1>
            <p className="text-body mt-1">
              {formatDate(period.start_date)} - {formatDate(period.end_date)}
            </p>
          </div>
          <Link to="/entry" className="btn-primary">
            <Activity className="w-4 h-4" />
            Novo registro
          </Link>
        </div>
      </div>
      
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total de registros"
          value={metrics.total_entries || 0}
          subtitle={`${periodData?.stats?.processed_entries || 0} processados`}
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
          icon={BarChart3}
          color="accent"
        />
      </div>
      
      {/* Entries */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="heading-3">Registros do período</h2>
          <span className="text-sm text-foreground-tertiary">
            {entries.length} total
          </span>
        </div>
        
        {entries.length === 0 ? (
          <div className="card text-center py-12">
            <Clock className="w-12 h-12 text-foreground-tertiary mx-auto mb-4" />
            <p className="text-foreground-secondary">Nenhum registro neste período</p>
            <Link to="/entry" className="btn-primary mt-4 inline-flex">
              <Activity className="w-4 h-4" />
              Criar primeiro registro
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <EntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default PeriodDetail
