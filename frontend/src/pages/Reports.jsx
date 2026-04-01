import { useState } from 'react'
import { usePeriodContext } from '../contexts/PeriodContext'
import { 
  useFinalAnalysis, 
  useGenerateFinal, 
  useGenerateCustom,
  useCustomReports 
} from '../hooks/useAI'
import { useProjectsSummary } from '../hooks/useProjects'
import { FileText, Calendar, Download, Plus, ChevronDown, ChevronUp, Sparkles, ArrowRight } from 'lucide-react'
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const months = [
  { value: 0, label: 'Janeiro' },
  { value: 1, label: 'Fevereiro' },
  { value: 2, label: 'Março' },
  { value: 3, label: 'Abril' },
  { value: 4, label: 'Maio' },
  { value: 5, label: 'Junho' },
  { value: 6, label: 'Julho' },
  { value: 7, label: 'Agosto' },
  { value: 8, label: 'Setembro' },
  { value: 9, label: 'Outubro' },
  { value: 10, label: 'Novembro' },
  { value: 11, label: 'Dezembro' },
]

function Reports() {
  const { selectedPeriod } = usePeriodContext()
  
  const { data: finalAnalysis, isLoading: isLoadingFinal } = useFinalAnalysis(selectedPeriod?.id)
  const { data: customReports, isLoading: isLoadingCustom } = useCustomReports(selectedPeriod?.id)
  const { data: projectsSummary } = useProjectsSummary()
  
  const generateFinal = useGenerateFinal()
  const generateCustom = useGenerateCustom()
  
  const [activeTab, setActiveTab] = useState('final')
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [expandedReport, setExpandedReport] = useState(null)
  
  // Form state para relatório customizado
  const [customForm, setCustomForm] = useState({
    name: '',
    reportType: 'month_range', // 'month_range', 'custom'
    year: new Date().getFullYear(),
    startMonth: 0,
    endMonth: 2,
    start_date: '',
    end_date: '',
  })
  
  const handleGenerateFinal = async () => {
    if (!selectedPeriod) return
    await generateFinal.mutateAsync(selectedPeriod.id)
  }
  
  const handleGenerateCustom = async (e) => {
    e.preventDefault()
    if (!selectedPeriod) return
    
    let startDate, endDate, reportName
    
    if (customForm.reportType === 'month_range') {
      // Range de meses
      const startYear = customForm.year
      const endYear = customForm.endMonth < customForm.startMonth ? customForm.year + 1 : customForm.year
      
      startDate = startOfMonth(new Date(startYear, customForm.startMonth, 1))
      endDate = endOfMonth(new Date(endYear, customForm.endMonth, 1))
      
      const startMonthLabel = months.find(m => m.value === customForm.startMonth)?.label
      const endMonthLabel = months.find(m => m.value === customForm.endMonth)?.label
      
      if (customForm.startMonth === customForm.endMonth) {
        reportName = `${startMonthLabel} ${startYear}`
      } else {
        reportName = `${startMonthLabel} a ${endMonthLabel} ${startYear}`
      }
    } else {
      // Customizado com datas exatas
      startDate = parseISO(customForm.start_date)
      endDate = parseISO(customForm.end_date)
      reportName = customForm.name || 'Período Customizado'
    }
    
    await generateCustom.mutateAsync({
      periodId: selectedPeriod.id,
      data: {
        name: reportName,
        start_date: format(startDate, 'yyyy-MM-dd'),
        end_date: format(endDate, 'yyyy-MM-dd'),
      }
    })
    
    setShowCustomForm(false)
    setActiveTab('history')
  }
  
  const toggleExpand = (reportId) => {
    setExpandedReport(expandedReport === reportId ? null : reportId)
  }
  
  const handleCopyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
  }
  
  const formatDateRange = (start, end) => {
    try {
      return `${format(parseISO(start), 'dd/MM/yyyy')} - ${format(parseISO(end), 'dd/MM/yyyy')}`
    } catch {
      return ''
    }
  }
  
  // Gerar opções de exemplo baseadas em ano fiscal Abril-Março
  const getExamplePeriods = () => {
    const currentYear = new Date().getFullYear()
    return [
      { 
        name: 'Q1 (Abr-Jun)', 
        startMonth: 3, 
        endMonth: 5,
        description: '1º Quarter - Ano Fiscal'
      },
      { 
        name: 'Q2 (Jul-Set)', 
        startMonth: 6, 
        endMonth: 8,
        description: '2º Quarter - Ano Fiscal'
      },
      { 
        name: 'Q3 (Out-Dez)', 
        startMonth: 9, 
        endMonth: 11,
        description: '3º Quarter - Ano Fiscal'
      },
      { 
        name: 'Q4 (Jan-Mar)', 
        startMonth: 0, 
        endMonth: 2,
        description: '4º Quarter - Ano Fiscal'
      },
    ]
  }
  
  if (!selectedPeriod) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <FileText className="w-16 h-16 text-foreground-tertiary mb-4" />
        <h2 className="heading-2 mb-2">Nenhum período selecionado</h2>
        <p className="text-body">Selecione um período para gerar relatórios</p>
      </div>
    )
  }
  
  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div>
        <h1 className="heading-1">Relatórios</h1>
        <p className="text-body mt-1">
          Gere relatórios para ciclos de reconhecimento
        </p>
      </div>
      
      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border">
        <button
          onClick={() => setActiveTab('final')}
          className={`px-4 py-3 text-sm font-medium transition-colors relative ${
            activeTab === 'final' ? 'text-foreground' : 'text-foreground-secondary hover:text-foreground'
          }`}
        >
          Relatório Final
          {activeTab === 'final' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('custom')}
          className={`px-4 py-3 text-sm font-medium transition-colors relative ${
            activeTab === 'custom' ? 'text-foreground' : 'text-foreground-secondary hover:text-foreground'
          }`}
        >
          Relatório Customizado
          {activeTab === 'custom' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-3 text-sm font-medium transition-colors relative ${
            activeTab === 'history' ? 'text-foreground' : 'text-foreground-secondary hover:text-foreground'
          }`}
        >
          Histórico
          {activeTab === 'history' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
          )}
        </button>
      </div>
      
      {/* Relatório Final */}
      {activeTab === 'final' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="heading-2">Relatório Final - {selectedPeriod.name}</h2>
              <p className="text-body mt-1">
                Documento completo com todas as atividades do período
              </p>
            </div>
            <button
              onClick={handleGenerateFinal}
              disabled={generateFinal.isLoading}
              className="btn-primary"
            >
              {generateFinal.isLoading ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  Gerando...
                </>
              ) : finalAnalysis?.analysis ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  Regenerar
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  Gerar Relatório
                </>
              )}
            </button>
          </div>
          
          {isLoadingFinal ? (
            <div className="card space-y-4">
              <div className="skeleton h-8 w-2/3"></div>
              <div className="skeleton h-4 w-full"></div>
              <div className="skeleton h-4 w-5/6"></div>
            </div>
          ) : finalAnalysis?.analysis ? (
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary-muted flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">{selectedPeriod.name}</h3>
                    <p className="text-sm text-foreground-tertiary">
                      Gerado em {format(parseISO(finalAnalysis.analysis.created_at), 'dd/MM/yyyy')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleCopyToClipboard(finalAnalysis.analysis.summary)}
                  className="btn-secondary"
                >
                  <Download className="w-4 h-4" />
                  Copiar
                </button>
              </div>
              
              <div className="prose prose-invert max-w-none">
                <div className="p-6 bg-background-tertiary/50 rounded-lg whitespace-pre-line text-foreground-secondary leading-relaxed max-h-[600px] overflow-y-auto">
                  {finalAnalysis.analysis.summary}
                </div>
              </div>
              
              {/* Métricas */}
              {finalAnalysis.analysis.structured_data && (
                <div className="mt-6 pt-6 border-t border-border">
                  <h4 className="text-sm font-medium text-foreground mb-3">Resumo das métricas</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="p-3 bg-background-tertiary rounded-lg text-center">
                      <p className="text-xl font-bold text-foreground">
                        {finalAnalysis.analysis.structured_data.total_entries || 0}
                      </p>
                      <p className="text-xs text-foreground-tertiary">Total de registros</p>
                    </div>
                    <div className="p-3 bg-background-tertiary rounded-lg text-center">
                      <p className="text-xl font-bold text-green-500">
                        {finalAnalysis.analysis.structured_data.high_impact_count || 0}
                      </p>
                      <p className="text-xs text-foreground-tertiary">Alto impacto</p>
                    </div>
                    <div className="p-3 bg-background-tertiary rounded-lg text-center">
                      <p className="text-xl font-bold text-accent">
                        {Object.keys(finalAnalysis.analysis.structured_data.activities_by_type || {}).length}
                      </p>
                      <p className="text-xs text-foreground-tertiary">Categorias</p>
                    </div>
                    <div className="p-3 bg-background-tertiary rounded-lg text-center">
                      <p className="text-xl font-bold text-primary">
                        {finalAnalysis.analysis.structured_data.technologies_used?.length || 0}
                      </p>
                      <p className="text-xs text-foreground-tertiary">Tecnologias</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="card text-center py-16">
              <FileText className="w-16 h-16 text-foreground-tertiary mx-auto mb-4" />
              <h3 className="heading-3 mb-2">Relatório ainda não gerado</h3>
              <p className="text-body max-w-md mx-auto mb-6">
                Gere o relatório final para ter um documento completo com todas as suas 
                conquistas e o contexto dos projetos trabalhados.
              </p>
              <button
                onClick={handleGenerateFinal}
                disabled={generateFinal.isLoading}
                className="btn-primary"
              >
                {generateFinal.isLoading ? 'Gerando...' : 'Gerar Relatório Final'}
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* Relatório Customizado */}
      {activeTab === 'custom' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="heading-2">Relatório Customizado</h2>
              <p className="text-body mt-1">
                Selecione o range de meses para gerar o relatório
              </p>
            </div>
            <button
              onClick={() => setShowCustomForm(!showCustomForm)}
              className="btn-primary"
            >
              {showCustomForm ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  Cancelar
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Novo Relatório
                </>
              )}
            </button>
          </div>
          
          {/* Form */}
          {showCustomForm && (
            <div className="card animate-slide-up">
              <form onSubmit={handleGenerateCustom} className="space-y-6">
                {/* Tipo de relatório */}
                <div>
                  <label className="block text-sm font-medium text-foreground-secondary mb-2">
                    Tipo de Período
                  </label>
                  <div className="flex gap-2">
                    {[
                      { value: 'month_range', label: 'Range de Meses' },
                      { value: 'custom', label: 'Datas Exatas' },
                    ].map((type) => (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => setCustomForm({ ...customForm, reportType: type.value })}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          customForm.reportType === type.value
                            ? 'bg-primary text-white'
                            : 'bg-background-tertiary text-foreground-secondary hover:text-foreground'
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>
                
                {customForm.reportType === 'month_range' && (
                  <div className="space-y-4">
                    {/* Ano de referência */}
                    <div>
                      <label className="block text-sm font-medium text-foreground-secondary mb-1">
                        Ano de Referência
                      </label>
                      <input
                        type="number"
                        value={customForm.year}
                        onChange={(e) => setCustomForm({ ...customForm, year: parseInt(e.target.value) })}
                        className="input w-32"
                        min="2020"
                        max="2030"
                      />
                    </div>
                    
                    {/* Seleção de mês inicial e final */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-foreground-secondary mb-1">
                          Mês Inicial
                        </label>
                        <select
                          value={customForm.startMonth}
                          onChange={(e) => setCustomForm({ ...customForm, startMonth: parseInt(e.target.value) })}
                          className="input"
                        >
                          {months.map((m) => (
                            <option key={m.value} value={m.value}>{m.label}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-foreground-secondary mb-1">
                          Mês Final
                        </label>
                        <select
                          value={customForm.endMonth}
                          onChange={(e) => setCustomForm({ ...customForm, endMonth: parseInt(e.target.value) })}
                          className="input"
                        >
                          {months.map((m) => (
                            <option key={m.value} value={m.value}>{m.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    
                    {/* Preview do período */}
                    <div className="p-4 bg-accent-muted/20 border border-accent/20 rounded-lg">
                      <p className="text-sm text-accent font-medium">
                        Período selecionado:
                      </p>
                      <p className="text-foreground mt-1">
                        {months.find(m => m.value === customForm.startMonth)?.label}
                        {' '}
                        {customForm.endMonth < customForm.startMonth ? customForm.year + 1 : customForm.year}
                        {' '}a{' '}
                        {months.find(m => m.value === customForm.endMonth)?.label}
                        {' '}
                        {customForm.endMonth < customForm.startMonth ? customForm.year + 1 : customForm.year}
                      </p>
                      {customForm.endMonth < customForm.startMonth && (
                        <p className="text-xs text-foreground-tertiary mt-1">
                          * Período cruza o ano (ex: Nov {customForm.year} a Fev {customForm.year + 1})
                        </p>
                      )}
                    </div>
                  </div>
                )}
                
                {customForm.reportType === 'custom' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-foreground-secondary mb-1">
                        Nome do Relatório
                      </label>
                      <input
                        type="text"
                        value={customForm.name}
                        onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })}
                        className="input"
                        placeholder="Ex: Sprint 15, Ciclo de Reconhecimento..."
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-foreground-secondary mb-1">
                          Data Inicial
                        </label>
                        <input
                          type="date"
                          value={customForm.start_date}
                          onChange={(e) => setCustomForm({ ...customForm, start_date: e.target.value })}
                          className="input"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-foreground-secondary mb-1">
                          Data Final
                        </label>
                        <input
                          type="date"
                          value={customForm.end_date}
                          onChange={(e) => setCustomForm({ ...customForm, end_date: e.target.value })}
                          className="input"
                          required
                        />
                      </div>
                    </div>
                  </>
                )}
                
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(false)}
                    className="btn-secondary flex-1"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={generateCustom.isLoading}
                    className="btn-primary flex-1"
                  >
                    {generateCustom.isLoading ? (
                      <>
                        <Sparkles className="w-4 h-4 animate-spin" />
                        Gerando...
                      </>
                    ) : (
                      <>
                        <FileText className="w-4 h-4" />
                        Gerar Relatório
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
          
          {/* Exemplos de períodos comuns */}
          {!showCustomForm && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-foreground-secondary">Exemplos de períodos</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {getExamplePeriods().map((example) => (
                  <button
                    key={example.name}
                    onClick={() => {
                      setCustomForm({ 
                        ...customForm, 
                        reportType: 'month_range',
                        startMonth: example.startMonth,
                        endMonth: example.endMonth,
                      })
                      setShowCustomForm(true)
                    }}
                    className="card-hover p-4 text-left flex items-center gap-3"
                  >
                    <Calendar className="w-8 h-8 text-primary" />
                    <div>
                      <p className="font-medium text-foreground">{example.name}</p>
                      <p className="text-xs text-foreground-secondary">{example.description}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-foreground-tertiary ml-auto" />
                  </button>
                ))}
              </div>
              
              <div className="card bg-accent-muted/10 border-accent/20">
                <p className="text-sm text-foreground-secondary">
                  <strong className="text-accent">Dica:</strong> Você pode criar relatórios para qualquer período, 
                  como quarters de ano fiscal (Abr-Mar), semestres, ou qualquer range de meses que fizer sentido 
                  para sua empresa.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Histórico */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <div>
            <h2 className="heading-2">Histórico de Relatórios</h2>
            <p className="text-body mt-1">
              Relatórios customizados gerados anteriormente
            </p>
          </div>
          
          {isLoadingCustom ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card">
                  <div className="skeleton h-6 w-1/3 mb-2"></div>
                  <div className="skeleton h-4 w-1/4"></div>
                </div>
              ))}
            </div>
          ) : customReports?.analyses?.length === 0 ? (
            <div className="card text-center py-12">
              <Calendar className="w-12 h-12 text-foreground-tertiary mx-auto mb-4" />
              <p className="text-foreground-secondary">Nenhum relatório customizado gerado</p>
              <p className="text-sm text-foreground-tertiary mt-1">
                Gere seu primeiro relatório customizado
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {customReports?.analyses?.map((report) => {
                const isExpanded = expandedReport === report.id
                const customPeriod = report.structured_data?.custom_period
                
                return (
                  <div key={report.id} className="card-hover">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <FileText className="w-5 h-5 text-accent" />
                          <h3 className="font-medium text-foreground">
                            {customPeriod?.name || 'Relatório Customizado'}
                          </h3>
                        </div>
                        
                        {customPeriod && (
                          <p className="text-sm text-foreground-secondary mt-1">
                            {formatDateRange(customPeriod.start_date, customPeriod.end_date)}
                          </p>
                        )}
                        
                        <p className="text-xs text-foreground-tertiary mt-1">
                          Gerado em {format(parseISO(report.created_at), 'dd/MM/yyyy HH:mm')}
                        </p>
                        
                        {isExpanded && (
                          <div className="mt-4 animate-fade-in">
                            <div className="p-4 bg-background-tertiary/50 rounded-lg whitespace-pre-line text-sm text-foreground-secondary max-h-[400px] overflow-y-auto">
                              {report.summary}
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => toggleExpand(report.id)}
                          className="p-2 text-foreground-tertiary hover:text-foreground hover:bg-background-tertiary rounded-lg"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-5 h-5" />
                          ) : (
                            <ChevronDown className="w-5 h-5" />
                          )}
                        </button>
                        <button
                          onClick={() => handleCopyToClipboard(report.summary)}
                          className="p-2 text-foreground-tertiary hover:text-primary hover:bg-primary/10 rounded-lg"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default Reports
