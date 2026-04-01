import { useState } from 'react'
import { useEntries } from '../hooks/useEntries'
import { usePeriodContext } from '../contexts/PeriodContext'
import EntryCard from '../components/EntryCard'
import { Search, Calendar, Filter, ChevronLeft, ChevronRight } from 'lucide-react'
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns'
import { ptBR } from 'date-fns/locale'

function Timeline() {
  const { selectedPeriod } = usePeriodContext()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState('list') // 'list' ou 'calendar'
  
  const { data: entriesData, isLoading } = useEntries({
    period_id: selectedPeriod?.id,
    per_page: 50,
  })
  
  const entries = entriesData?.entries || []
  
  // Agrupar entradas por data
  const entriesByDate = entries.reduce((acc, entry) => {
    const date = entry.date
    if (!acc[date]) acc[date] = []
    acc[date].push(entry)
    return acc
  }, {})
  
  // Dias do mês atual
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })
  
  const hasEntryOnDate = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    return entriesByDate[dateStr]?.length > 0
  }
  
  const navigateMonth = (direction) => {
    const newMonth = new Date(currentMonth)
    newMonth.setMonth(newMonth.getMonth() + direction)
    setCurrentMonth(newMonth)
  }
  
  const filteredEntries = searchQuery
    ? entries.filter(e => 
        e.content.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : entries
  
  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="heading-1">Timeline</h1>
          <p className="text-body mt-1">
            Visualize todas as suas atividades
          </p>
        </div>
        
        {/* View Toggle */}
        <div className="flex items-center gap-2 bg-background-secondary p-1 rounded-lg">
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'list' 
                ? 'bg-background-tertiary text-foreground' 
                : 'text-foreground-secondary hover:text-foreground'
            }`}
          >
            Lista
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'calendar' 
                ? 'bg-background-tertiary text-foreground' 
                : 'text-foreground-secondary hover:text-foreground'
            }`}
          >
            Calendário
          </button>
        </div>
      </div>
      
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-tertiary" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar em suas atividades..."
          className="input pl-10"
        />
      </div>
      
      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="card">
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => navigateMonth(-1)}
              className="p-2 hover:bg-background-tertiary rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="font-medium text-foreground capitalize">
              {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
            </h3>
            <button
              onClick={() => navigateMonth(1)}
              className="p-2 hover:bg-background-tertiary rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
              <div key={day} className="text-center text-xs text-foreground-tertiary py-2">
                {day}
              </div>
            ))}
          </div>
          
          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {daysInMonth.map((date) => {
              const hasEntry = hasEntryOnDate(date)
              const isToday = isSameDay(date, new Date())
              
              return (
                <div
                  key={date.toISOString()}
                  className={`
                    aspect-square p-2 rounded-lg border transition-colors
                    ${hasEntry 
                      ? 'bg-primary-muted border-primary/30' 
                      : 'bg-background-tertiary/50 border-transparent'
                    }
                    ${isToday ? 'ring-2 ring-accent' : ''}
                  `}
                >
                  <span className={`text-sm ${isToday ? 'font-bold text-accent' : 'text-foreground'}`}>
                    {format(date, 'd')}
                  </span>
                  {hasEntry && (
                    <div className="mt-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary mx-auto"></div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
      
      {/* Entries List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card">
                <div className="skeleton h-6 w-1/3 mb-2"></div>
                <div className="skeleton h-4 w-3/4"></div>
              </div>
            ))}
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="card text-center py-12">
            <Calendar className="w-12 h-12 text-foreground-tertiary mx-auto mb-4" />
            <p className="text-foreground-secondary">
              {searchQuery ? 'Nenhum resultado encontrado' : 'Nenhum registro ainda'}
            </p>
          </div>
        ) : (
          filteredEntries.map((entry) => (
            <EntryCard key={entry.id} entry={entry} />
          ))
        )}
      </div>
    </div>
  )
}

export default Timeline
