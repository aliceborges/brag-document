import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Sparkles, Clock, AlertCircle, Briefcase } from 'lucide-react'

const typeLabels = {
  projeto: 'Projeto',
  manutencao: 'Manutenção',
  suporte: 'Suporte',
  reuniao: 'Reunião',
  estudo: 'Estudo',
  unknown: 'Outro',
}

const typeColors = {
  projeto: 'bg-blue-500/10 text-blue-500',
  manutencao: 'bg-orange-500/10 text-orange-500',
  suporte: 'bg-purple-500/10 text-purple-500',
  reuniao: 'bg-yellow-500/10 text-yellow-500',
  estudo: 'bg-green-500/10 text-green-500',
  unknown: 'bg-gray-500/10 text-gray-500',
}

const impactColors = {
  critico: 'text-red-500',
  alto: 'text-green-500',
  medio: 'text-yellow-500',
  baixo: 'text-foreground-tertiary',
}

function EntryCard({ entry, showDate = true }) {
  const isProcessed = entry.is_processed
  const aiData = entry.ai_processed
  
  const activityType = aiData?.classification?.type || 'unknown'
  const impactLevel = aiData?.classification?.impact || 'unknown'
  
  const formatDate = (dateStr) => {
    try {
      return format(parseISO(dateStr), "dd 'de' MMMM", { locale: ptBR })
    } catch {
      return dateStr
    }
  }
  
  return (
    <div className="card-hover group">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {showDate && (
              <span className="text-xs text-foreground-tertiary">
                {formatDate(entry.date)}
              </span>
            )}
            
            {isProcessed ? (
              <>
                <span className={`badge ${typeColors[activityType]}`}>
                  {typeLabels[activityType]}
                </span>
                {impactLevel !== 'unknown' && (
                  <span className={`text-xs font-medium ${impactColors[impactLevel]}`}>
                    Impacto {impactLevel}
                  </span>
                )}
              </>
            ) : (
              <span className="badge badge-secondary flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Aguardando processamento
              </span>
            )}
          </div>
          
          <p className="text-sm text-foreground mt-2 line-clamp-3">
            {entry.content}
          </p>
          
          {aiData?.summary && (
            <div className="flex items-start gap-2 mt-3 p-3 bg-background-tertiary/50 rounded-lg">
              <Sparkles className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <p className="text-xs text-foreground-secondary">
                {aiData.summary}
              </p>
            </div>
          )}
          
          {/* Projetos relacionados */}
          {aiData?.related_projects && aiData.related_projects.length > 0 && (
            <div className="flex items-center gap-2 mt-3">
              <Briefcase className="w-4 h-4 text-foreground-tertiary flex-shrink-0" />
              <div className="flex flex-wrap gap-1">
                {aiData.related_projects.map((proj) => (
                  <span 
                    key={proj.id} 
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      proj.importance === 'critical' ? 'bg-red-500/10 text-red-500' :
                      proj.importance === 'high' ? 'bg-orange-500/10 text-orange-500' :
                      'bg-background-tertiary text-foreground-secondary'
                    }`}
                  >
                    {proj.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      
      {!isProcessed && (
        <div className="flex items-center gap-2 mt-3 text-xs text-foreground-tertiary">
          <AlertCircle className="w-4 h-4" />
          <span>Esta entrada será processada pela IA automaticamente</span>
        </div>
      )}
    </div>
  )
}

export default EntryCard
