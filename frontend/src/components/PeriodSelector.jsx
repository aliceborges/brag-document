import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Plus, Calendar } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

function PeriodSelector({ periods, selectedPeriod, isLoading }) {
  const [isOpen, setIsOpen] = useState(false)
  
  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-10 bg-background-tertiary rounded-lg"></div>
      </div>
    )
  }
  
  if (periods.length === 0) {
    return (
      <Link
        to="/periods"
        className="flex items-center justify-center gap-2 w-full px-4 py-3 
                   bg-primary-muted text-primary rounded-lg text-sm font-medium
                   hover:bg-primary/20 transition-colors"
      >
        <Plus className="w-4 h-4" />
        Criar primeiro período
      </Link>
    )
  }
  
  const formatPeriodDate = (dateStr) => {
    try {
      return format(parseISO(dateStr), 'MMM yyyy', { locale: ptBR })
    } catch {
      return dateStr
    }
  }
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 
                   bg-background-tertiary hover:bg-border-hover 
                   rounded-lg transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Calendar className="w-5 h-5 text-foreground-tertiary flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {selectedPeriod?.name || 'Selecionar período'}
            </p>
            {selectedPeriod && (
              <p className="text-xs text-foreground-tertiary">
                {formatPeriodDate(selectedPeriod.start_date)} - {formatPeriodDate(selectedPeriod.end_date)}
              </p>
            )}
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-foreground-tertiary transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 right-0 mt-2 py-2 
                          bg-background-secondary border border-border 
                          rounded-lg shadow-xl z-50 max-h-64 overflow-y-auto">
            {periods.map((period) => (
              <button
                key={period.id}
                onClick={() => {
                  // Aqui você chamaria selectPeriod(period.id)
                  setIsOpen(false)
                }}
                className={`w-full px-4 py-3 text-left hover:bg-background-tertiary transition-colors
                           ${selectedPeriod?.id === period.id ? 'bg-primary-muted/50' : ''}`}
              >
                <p className="text-sm font-medium text-foreground">{period.name}</p>
                <p className="text-xs text-foreground-tertiary">
                  {formatPeriodDate(period.start_date)} - {formatPeriodDate(period.end_date)}
                </p>
              </button>
            ))}
            <div className="border-t border-border mt-2 pt-2">
              <Link
                to="/periods"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 px-4 py-3 text-sm text-primary hover:bg-background-tertiary"
              >
                <Plus className="w-4 h-4" />
                Gerenciar períodos
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default PeriodSelector
