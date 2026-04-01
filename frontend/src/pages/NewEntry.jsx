import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useCreateEntry, useUpdateEntry, useEntries } from '../hooks/useEntries'
import { useAIPreview } from '../hooks/useAI'
import { usePeriodContext } from '../contexts/PeriodContext'
import { Send, Sparkles, Calendar, AlertCircle, Edit3, Plus } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

function NewEntry() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { selectedPeriod, periods } = usePeriodContext()
  
  // Pegar data da URL ou usar hoje
  const dateParam = searchParams.get('date')
  const [date, setDate] = useState(dateParam || format(new Date(), 'yyyy-MM-dd'))
  const [periodId, setPeriodId] = useState(selectedPeriod?.id || '')
  const [content, setContent] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const [existingEntry, setExistingEntry] = useState(null)
  
  const createEntry = useCreateEntry()
  const updateEntry = useUpdateEntry()
  const aiPreview = useAIPreview()
  
  // Buscar entradas existentes para verificar se já tem uma na data selecionada
  const { data: entriesData } = useEntries({ 
    period_id: periodId || undefined,
    date_from: date,
    date_to: date,
  })
  
  // Verificar se já existe entrada na data selecionada
  useEffect(() => {
    if (entriesData?.entries) {
      const existing = entriesData.entries.find(e => e.date === date)
      if (existing) {
        setExistingEntry(existing)
        setContent(existing.content)
      } else {
        setExistingEntry(null)
        // Só limpa o conteúdo se não estiver editando (evita perder digitação)
        if (!content || content === existingEntry?.content) {
          setContent('')
        }
      }
    }
  }, [entriesData, date])
  
  // Atualizar periodId quando selectedPeriod mudar
  useEffect(() => {
    if (selectedPeriod && !periodId) {
      setPeriodId(selectedPeriod.id)
    }
  }, [selectedPeriod])
  
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!content.trim() || !periodId) return
    
    if (existingEntry) {
      // Atualizar entrada existente
      await updateEntry.mutateAsync({
        id: existingEntry.id,
        data: {
          content: content.trim(),
          period_id: parseInt(periodId),
          date,
        }
      })
    } else {
      // Criar nova entrada
      await createEntry.mutateAsync({
        period_id: parseInt(periodId),
        content: content.trim(),
        date,
      })
    }
    
    navigate('/')
  }
  
  const handlePreview = async () => {
    if (!content.trim() || content.length < 10) return
    
    setShowPreview(true)
    await aiPreview.mutateAsync(content.trim())
  }
  
  const previewData = aiPreview.data?.preview
  
  const typeLabels = {
    projeto: 'Projeto',
    manutencao: 'Manutenção',
    suporte: 'Suporte',
    reuniao: 'Reunião',
    estudo: 'Estudo',
  }
  
  const formatDateDisplay = (dateStr) => {
    try {
      return format(parseISO(dateStr), "dd 'de' MMMM", { locale: ptBR })
    } catch {
      return dateStr
    }
  }
  
  const isToday = date === format(new Date(), 'yyyy-MM-dd')
  
  return (
    <div className="max-w-2xl mx-auto pb-20 lg:pb-0">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          {existingEntry ? (
            <>
              <Edit3 className="w-5 h-5 text-accent" />
              <span className="badge badge-accent">Editando</span>
            </>
          ) : (
            <>
              <Plus className="w-5 h-5 text-primary" />
              <span className="badge badge-primary">Novo</span>
            </>
          )}
        </div>
        <h1 className="heading-1">
          {existingEntry ? 'Editar registro' : 'Novo registro'}
        </h1>
        <p className="text-body mt-1">
          {isToday 
            ? (existingEntry 
                ? `Você já registrou uma atividade hoje. Edite abaixo.` 
                : 'Documente sua atividade profissional do dia')
            : `Registro para ${formatDateDisplay(date)}`
          }
        </p>
      </div>
      
      {/* Alerta se já existe entrada hoje */}
      {isToday && existingEntry && (
        <div className="mb-6 p-4 bg-accent-muted/30 border border-accent/20 rounded-lg">
          <p className="text-sm text-foreground-secondary">
            <strong className="text-accent">Você já registrou uma atividade hoje.</strong>
            {' '}Edite o texto abaixo para atualizar seu registro. 
            Apenas <strong>uma entrada por dia</strong> é permitida.
          </p>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Period & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground-secondary mb-2">
              Período
            </label>
            <select
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              className="input"
              required
              disabled={!!existingEntry} // Não permite mudar período se editando
            >
              <option value="">Selecione um período</option>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {existingEntry && (
              <p className="text-xs text-foreground-tertiary mt-1">
                Período não pode ser alterado ao editar
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-foreground-secondary mb-2">
              Data
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-tertiary" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input pl-10"
                required
                max={format(new Date(), 'yyyy-MM-dd')} // Não permite datas futuras
              />
            </div>
          </div>
        </div>
        
        {/* Content */}
        <div>
          <label className="block text-sm font-medium text-foreground-secondary mb-2">
            Descrição da atividade
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Descreva o que você trabalhou. Seja específico sobre:&#10;- O que foi feito&#10;- Tecnologias utilizadas&#10;- Resultados alcançados&#10;- Colaboração com a equipe"
            className="input min-h-[200px] resize-none"
            required
          />
          <div className="flex justify-between items-center mt-2">
            <span className="text-xs text-foreground-tertiary">
              {content.length} caracteres
            </span>
            {!showPreview && content.length >= 10 && (
              <button
                type="button"
                onClick={handlePreview}
                disabled={aiPreview.isLoading}
                className="text-sm text-accent hover:text-accent-hover flex items-center gap-1"
              >
                <Sparkles className="w-4 h-4" />
                {aiPreview.isLoading ? 'Analisando...' : 'Pré-visualizar com IA'}
              </button>
            )}
          </div>
        </div>
        
        {/* AI Preview */}
        {showPreview && (
          <div className="card border-accent/20 bg-accent-muted/10 animate-fade-in">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-accent" />
              <h3 className="font-medium text-accent">Análise da IA</h3>
            </div>
            
            {aiPreview.isLoading ? (
              <div className="flex items-center gap-3 py-4">
                <div className="w-5 h-5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
                <span className="text-sm text-foreground-secondary">
                  Analisando sua atividade...
                </span>
              </div>
            ) : previewData ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-foreground-tertiary mb-1">Resumo</p>
                  <p className="text-sm text-foreground">{previewData.summary}</p>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  <div>
                    <p className="text-xs text-foreground-tertiary mb-1">Tipo</p>
                    <span className="badge badge-primary">
                      {typeLabels[previewData.classification?.type] || previewData.classification?.type}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-foreground-tertiary mb-1">Impacto</p>
                    <span className="badge badge-accent">
                      {previewData.classification?.impact}
                    </span>
                  </div>
                </div>
                
                {previewData.extracted_data?.technologies?.length > 0 && (
                  <div>
                    <p className="text-xs text-foreground-tertiary mb-1">Tecnologias detectadas</p>
                    <div className="flex flex-wrap gap-1">
                      {previewData.extracted_data.technologies.map((tech) => (
                        <span key={tech} className="badge badge-secondary">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-foreground-secondary">
                Não foi possível gerar a pré-visualização
              </p>
            )}
          </div>
        )}
        
        {/* Submit */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary flex-1"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!content.trim() || !periodId || createEntry.isLoading || updateEntry.isLoading}
            className="btn-primary flex-1"
          >
            {createEntry.isLoading || updateEntry.isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Salvando...
              </>
            ) : existingEntry ? (
              <>
                <Edit3 className="w-4 h-4" />
                Atualizar registro
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Registrar atividade
              </>
            )}
          </button>
        </div>
        
        {!periodId && (
          <div className="flex items-center gap-2 text-xs text-warning">
            <AlertCircle className="w-4 h-4" />
            <span>Selecione um período para continuar</span>
          </div>
        )}
      </form>
    </div>
  )
}

export default NewEntry
