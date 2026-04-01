import { useState } from 'react'
import { usePeriodContext } from '../contexts/PeriodContext'
import { useFinalAnalysis, useGenerateFinal } from '../hooks/useAI'
import { FileText, Download, Sparkles, RefreshCw, CheckCircle } from 'lucide-react'

function FinalReport() {
  const { selectedPeriod } = usePeriodContext()
  const { data: finalAnalysis, isLoading: isLoadingAnalysis } = useFinalAnalysis(selectedPeriod?.id)
  const generateFinal = useGenerateFinal()
  
  const [isGenerating, setIsGenerating] = useState(false)
  
  const handleGenerate = async () => {
    if (!selectedPeriod) return
    setIsGenerating(true)
    await generateFinal.mutateAsync(selectedPeriod.id)
    setIsGenerating(false)
  }
  
  const analysis = finalAnalysis?.analysis
  
  const handleCopyToClipboard = () => {
    if (analysis?.summary) {
      navigator.clipboard.writeText(analysis.summary)
    }
  }
  
  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="heading-1">Relatório Final</h1>
          <p className="text-body mt-1">
            Documento completo do seu período
          </p>
        </div>
        
        <button
          onClick={handleGenerate}
          disabled={!selectedPeriod || generateFinal.isLoading || isGenerating}
          className="btn-primary"
        >
          {generateFinal.isLoading || isGenerating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Gerando...
            </>
          ) : analysis ? (
            <>
              <RefreshCw className="w-4 h-4" />
              Regenerar
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Gerar relatório
            </>
          )}
        </button>
      </div>
      
      {/* Report Content */}
      {isLoadingAnalysis ? (
        <div className="card space-y-4">
          <div className="skeleton h-8 w-2/3"></div>
          <div className="skeleton h-4 w-full"></div>
          <div className="skeleton h-4 w-5/6"></div>
          <div className="skeleton h-4 w-4/5"></div>
        </div>
      ) : analysis ? (
        <div className="space-y-4">
          {/* Success Banner */}
          <div className="flex items-center gap-3 p-4 bg-green-500/10 text-green-500 rounded-lg">
            <CheckCircle className="w-5 h-5" />
            <p className="text-sm">
              Relatório gerado com sucesso! Última atualização:{' '}
              {new Date(analysis.updated_at).toLocaleDateString('pt-BR')}
            </p>
          </div>
          
          {/* Report Card */}
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary-muted flex items-center justify-center">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium text-foreground">
                    {selectedPeriod?.name}
                  </h3>
                  <p className="text-sm text-foreground-tertiary">
                    Relatório completo gerado pela IA
                  </p>
                </div>
              </div>
              
              <button
                onClick={handleCopyToClipboard}
                className="btn-secondary"
              >
                <Download className="w-4 h-4" />
                Copiar
              </button>
            </div>
            
            {/* Report Text */}
            <div className="prose prose-invert max-w-none">
              <div className="p-6 bg-background-tertiary/50 rounded-lg whitespace-pre-line text-foreground-secondary leading-relaxed">
                {analysis.summary}
              </div>
            </div>
            
            {/* Stats Summary */}
            {analysis.structured_data && (
              <div className="mt-6 pt-6 border-t border-border">
                <h4 className="text-sm font-medium text-foreground mb-3">Resumo das métricas</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-3 bg-background-tertiary rounded-lg text-center">
                    <p className="text-xl font-bold text-foreground">
                      {analysis.structured_data.total_entries || 0}
                    </p>
                    <p className="text-xs text-foreground-tertiary">Total de registros</p>
                  </div>
                  <div className="p-3 bg-background-tertiary rounded-lg text-center">
                    <p className="text-xl font-bold text-green-500">
                      {analysis.structured_data.high_impact_count || 0}
                    </p>
                    <p className="text-xs text-foreground-tertiary">Alto impacto</p>
                  </div>
                  <div className="p-3 bg-background-tertiary rounded-lg text-center">
                    <p className="text-xl font-bold text-accent">
                      {Object.keys(analysis.structured_data.activities_by_type || {}).length}
                    </p>
                    <p className="text-xs text-foreground-tertiary">Categorias</p>
                  </div>
                  <div className="p-3 bg-background-tertiary rounded-lg text-center">
                    <p className="text-xl font-bold text-primary">
                      {analysis.structured_data.technologies_used?.length || 0}
                    </p>
                    <p className="text-xs text-foreground-tertiary">Tecnologias</p>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* Export Options */}
          <div className="card">
            <h4 className="font-medium text-foreground mb-4">Exportar relatório</h4>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleCopyToClipboard}
                className="btn-secondary"
              >
                Copiar para área de transferência
              </button>
              <span className="text-sm text-foreground-tertiary flex items-center">
                (Exportação para PDF em breve)
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="card text-center py-16">
          <div className="w-20 h-20 rounded-2xl bg-primary-muted flex items-center justify-center mx-auto mb-6">
            <FileText className="w-10 h-10 text-primary" />
          </div>
          <h3 className="heading-3 mb-2">Relatório ainda não gerado</h3>
          <p className="text-body max-w-md mx-auto mb-6">
            Gere seu relatório final para ter um documento profissional completo 
            com todas as suas conquistas do período.
          </p>
          <button
            onClick={handleGenerate}
            disabled={!selectedPeriod || generateFinal.isLoading}
            className="btn-primary"
          >
            {generateFinal.isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Gerar relatório agora
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}

export default FinalReport
