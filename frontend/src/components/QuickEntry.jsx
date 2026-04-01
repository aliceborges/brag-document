import { useState } from 'react'
import { Send, Sparkles, Edit3, CheckCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCreateEntry, useTodayEntry } from '../hooks/useEntries'
import { useAIPreview } from '../hooks/useAI'
import { usePeriodContext } from '../contexts/PeriodContext'
import { format } from 'date-fns'

function QuickEntry() {
  const [content, setContent] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const { selectedPeriod } = usePeriodContext()
  
  const createEntry = useCreateEntry()
  const aiPreview = useAIPreview()
  
  // Verificar se já existe entrada hoje
  const { data: todayData } = useTodayEntry()
  const todayEntry = todayData?.entry
  
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!content.trim() || !selectedPeriod) return
    
    await createEntry.mutateAsync({
      period_id: selectedPeriod.id,
      content: content.trim(),
    })
    
    setContent('')
    setShowPreview(false)
  }
  
  const handlePreview = async () => {
    if (!content.trim() || content.length < 10) return
    
    setShowPreview(true)
    await aiPreview.mutateAsync(content.trim())
  }
  
  const previewData = aiPreview.data?.preview
  
  // Se já existe entrada hoje, mostra resumo e link para editar
  if (todayEntry) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <h3 className="heading-3">Registro de hoje</h3>
        </div>
        
        <div className="p-4 bg-background-tertiary/50 rounded-lg mb-4">
          <p className="text-sm text-foreground line-clamp-4">
            {todayEntry.content}
          </p>
          <div className="flex items-center gap-2 mt-3">
            {todayEntry.is_processed && todayEntry.ai_processed && (
              <>
                <span className="badge badge-primary">
                  {todayEntry.ai_processed.classification?.type}
                </span>
                <span className="badge badge-accent">
                  {todayEntry.ai_processed.classification?.impact}
                </span>
              </>
            )}
          </div>
        </div>
        
        <Link 
          to="/entry" 
          className="btn-secondary w-full"
        >
          <Edit3 className="w-4 h-4" />
          Editar registro de hoje
        </Link>
        
        <p className="text-xs text-foreground-tertiary mt-3 text-center">
          Apenas um registro por dia é permitido
        </p>
      </div>
    )
  }
  
  return (
    <div className="card">
      <h3 className="heading-3 mb-4">Registro rápido</h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="O que você trabalhou hoje? Descreva suas atividades..."
            className="input min-h-[120px] resize-none"
            disabled={createEntry.isLoading}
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
                className="text-xs text-accent hover:text-accent-hover flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                {aiPreview.isLoading ? 'Analisando...' : 'Pré-visualizar IA'}
              </button>
            )}
          </div>
        </div>
        
        {showPreview && previewData && (
          <div className="p-4 bg-accent-muted/30 border border-accent/20 rounded-lg animate-fade-in">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Pré-visualização da IA</span>
            </div>
            <p className="text-sm text-foreground-secondary mb-3">
              {previewData.summary}
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="badge badge-secondary">
                {previewData.classification?.type}
              </span>
              <span className="badge badge-secondary">
                Impacto: {previewData.classification?.impact}
              </span>
            </div>
          </div>
        )}
        
        <button
          type="submit"
          disabled={!content.trim() || createEntry.isLoading || !selectedPeriod}
          className="btn-primary w-full"
        >
          {createEntry.isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Salvando...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Registrar atividade
            </>
          )}
        </button>
      </form>
    </div>
  )
}

export default QuickEntry
