import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePeriods, useCreatePeriod, useDeletePeriod } from '../hooks/usePeriods'
import { Plus, Calendar, Trash2, ChevronRight } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

function Periods() {
  const { data: periodsData, isLoading } = usePeriods()
  const createPeriod = useCreatePeriod()
  const deletePeriod = useDeletePeriod()
  
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    start_date: '',
    end_date: '',
  })
  
  const periods = periodsData?.periods || []
  
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    await createPeriod.mutateAsync({
      name: formData.name,
      start_date: formData.start_date,
      end_date: formData.end_date,
    })
    
    setFormData({ name: '', start_date: '', end_date: '' })
    setShowForm(false)
  }
  
  const handleDelete = async (id) => {
    if (!confirm('Tem certeza que deseja excluir este período? Todas as entradas serão perdidas.')) {
      return
    }
    
    await deletePeriod.mutateAsync(id)
  }
  
  const formatDate = (dateStr) => {
    try {
      return format(parseISO(dateStr), 'dd/MM/yyyy')
    } catch {
      return dateStr
    }
  }
  
  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="heading-1">Períodos</h1>
          <p className="text-body mt-1">
            Gerencie seus períodos de acompanhamento
          </p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Novo período
        </button>
      </div>
      
      {/* Create Form */}
      {showForm && (
        <div className="card animate-slide-up">
          <h3 className="heading-3 mb-4">Criar novo período</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground-secondary mb-1">
                Nome do período
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: 2026 - Avaliação de Performance"
                className="input"
                required
              />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground-secondary mb-1">
                  Data de início
                </label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground-secondary mb-1">
                  Data de término
                </label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  className="input"
                  required
                />
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn-secondary flex-1"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createPeriod.isLoading}
                className="btn-primary flex-1"
              >
                {createPeriod.isLoading ? 'Criando...' : 'Criar período'}
              </button>
            </div>
          </form>
        </div>
      )}
      
      {/* Periods List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card">
              <div className="skeleton h-6 w-1/3 mb-2"></div>
              <div className="skeleton h-4 w-1/4"></div>
            </div>
          ))}
        </div>
      ) : periods.length === 0 ? (
        <div className="card text-center py-12">
          <Calendar className="w-12 h-12 text-foreground-tertiary mx-auto mb-4" />
          <p className="text-foreground-secondary">Nenhum período criado</p>
          <p className="text-sm text-foreground-tertiary mt-1">
            Crie seu primeiro período para começar
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {periods.map((period) => (
            <div 
              key={period.id}
              className="card-hover flex items-center justify-between gap-4 group"
            >
              <Link 
                to={`/periods/${period.id}`}
                className="flex-1 min-w-0"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary-muted flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-medium text-foreground truncate">
                      {period.name}
                    </h3>
                    <p className="text-sm text-foreground-tertiary">
                      {formatDate(period.start_date)} - {formatDate(period.end_date)}
                    </p>
                  </div>
                </div>
              </Link>
              
              <div className="flex items-center gap-2">
                <span className="badge badge-secondary">
                  {period.entry_count} registros
                </span>
                <button
                  onClick={() => handleDelete(period.id)}
                  disabled={deletePeriod.isLoading}
                  className="p-2 text-foreground-tertiary hover:text-error 
                           hover:bg-error/10 rounded-lg transition-colors
                           opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <Link
                  to={`/periods/${period.id}`}
                  className="p-2 text-foreground-tertiary hover:text-foreground 
                           hover:bg-background-tertiary rounded-lg transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Periods
