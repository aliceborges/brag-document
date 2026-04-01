import { useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  useProjects, 
  useCreateProject, 
  useUpdateProject, 
  useDeleteProject 
} from '../hooks/useProjects'
import { 
  Plus, 
  Briefcase, 
  Trash2, 
  Edit3, 
  AlertCircle,
  CheckCircle,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react'

const importanceLabels = {
  critical: { label: 'Crítico', color: 'text-red-500 bg-red-500/10' },
  high: { label: 'Alto', color: 'text-orange-500 bg-orange-500/10' },
  medium: { label: 'Médio', color: 'text-yellow-500 bg-yellow-500/10' },
  low: { label: 'Baixo', color: 'text-green-500 bg-green-500/10' },
}

const statusLabels = {
  active: { label: 'Ativo', color: 'text-green-500 bg-green-500/10' },
  completed: { label: 'Concluído', color: 'text-blue-500 bg-blue-500/10' },
  paused: { label: 'Pausado', color: 'text-yellow-500 bg-yellow-500/10' },
  cancelled: { label: 'Cancelado', color: 'text-red-500 bg-red-500/10' },
}

function Projects() {
  const { data: projectsData, isLoading } = useProjects()
  const createProject = useCreateProject()
  const updateProject = useUpdateProject()
  const deleteProject = useDeleteProject()
  
  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [expandedProject, setExpandedProject] = useState(null)
  
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    business_context: '',
    importance_level: 'medium',
    status: 'active',
    tags: '',
    stakeholders: '',
  })
  
  const projects = projectsData?.projects || []
  
  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      description: '',
      business_context: '',
      importance_level: 'medium',
      status: 'active',
      tags: '',
      stakeholders: '',
    })
    setEditingProject(null)
  }
  
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    const data = {
      ...formData,
      tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
      stakeholders: formData.stakeholders.split(',').map(s => s.trim()).filter(Boolean),
    }
    
    if (editingProject) {
      await updateProject.mutateAsync({ id: editingProject.id, data })
    } else {
      await createProject.mutateAsync(data)
    }
    
    resetForm()
    setShowForm(false)
  }
  
  const handleEdit = (project) => {
    setEditingProject(project)
    setFormData({
      name: project.name,
      code: project.code || '',
      description: project.description || '',
      business_context: project.business_context || '',
      importance_level: project.importance_level,
      status: project.status,
      tags: project.tags?.join(', ') || '',
      stakeholders: project.stakeholders?.join(', ') || '',
    })
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  
  const handleDelete = async (id) => {
    if (!confirm('Tem certeza que deseja excluir este projeto?')) return
    await deleteProject.mutateAsync(id)
  }
  
  const toggleExpand = (projectId) => {
    setExpandedProject(expandedProject === projectId ? null : projectId)
  }
  
  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="heading-1">Projetos</h1>
          <p className="text-body mt-1">
            Gerencie seus projetos e contextos de negócio
          </p>
        </div>
        <button 
          onClick={() => {
            resetForm()
            setShowForm(!showForm)
          }}
          className="btn-primary"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancelar' : 'Novo projeto'}
        </button>
      </div>
      
      {/* Info Card */}
      <div className="card bg-accent-muted/10 border-accent/20">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-foreground mb-1">Por que cadastrar projetos?</h3>
            <p className="text-sm text-foreground-secondary">
              Ao cadastrar seus projetos com contexto de negócio e importância, a IA consegue 
              identificar automaticamente quando você trabalha em algo relevante e gerar 
              relatórios mais completos para ciclos de reconhecimento.
            </p>
          </div>
        </div>
      </div>
      
      {/* Form */}
      {showForm && (
        <div className="card animate-slide-up">
          <h3 className="heading-3 mb-4">
            {editingProject ? 'Editar projeto' : 'Novo projeto'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground-secondary mb-1">
                  Nome do projeto *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input"
                  required
                  placeholder="Ex: Sistema de Pagamentos"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground-secondary mb-1">
                  Código (opcional)
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="input"
                  placeholder="Ex: PAY-2024"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-foreground-secondary mb-1">
                Descrição (opcional)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input min-h-[80px] resize-none"
                placeholder="Breve descrição do projeto..."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-foreground-secondary mb-1">
                Contexto de negócio *
              </label>
              <textarea
                value={formData.business_context}
                onChange={(e) => setFormData({ ...formData, business_context: e.target.value })}
                className="input min-h-[100px] resize-none"
                required
                placeholder="Explique a importância deste projeto para o negócio. Ex: Este projeto é responsável por 40% da receita da empresa e atende 10 mil clientes diariamente."
              />
              <p className="text-xs text-foreground-tertiary mt-1">
                Este contexto será usado pela IA para avaliar a importância das suas atividades
              </p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground-secondary mb-1">
                  Nível de importância *
                </label>
                <select
                  value={formData.importance_level}
                  onChange={(e) => setFormData({ ...formData, importance_level: e.target.value })}
                  className="input"
                  required
                >
                  <option value="critical">🔴 Crítico - Essencial para o negócio</option>
                  <option value="high">🟠 Alto - Grande impacto</option>
                  <option value="medium">🟡 Médio - Impacto moderado</option>
                  <option value="low">🟢 Baixo - Impacto pequeno</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground-secondary mb-1">
                  Status *
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="input"
                  required
                >
                  <option value="active">Ativo</option>
                  <option value="completed">Concluído</option>
                  <option value="paused">Pausado</option>
                  <option value="cancelled">Cancelado</option>
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground-secondary mb-1">
                  Tags (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="input"
                  placeholder="backend, api, pagamentos"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground-secondary mb-1">
                  Stakeholders (separados por vírgula)
                </label>
                <input
                  type="text"
                  value={formData.stakeholders}
                  onChange={(e) => setFormData({ ...formData, stakeholders: e.target.value })}
                  className="input"
                  placeholder="Diretoria, Financeiro, TI"
                />
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  resetForm()
                  setShowForm(false)
                }}
                className="btn-secondary flex-1"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createProject.isLoading || updateProject.isLoading}
                className="btn-primary flex-1"
              >
                {createProject.isLoading || updateProject.isLoading ? (
                  'Salvando...'
                ) : editingProject ? (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Atualizar projeto
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Criar projeto
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
      
      {/* Projects List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card">
              <div className="skeleton h-6 w-1/3 mb-2"></div>
              <div className="skeleton h-4 w-1/4"></div>
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="card text-center py-12">
          <Briefcase className="w-12 h-12 text-foreground-tertiary mx-auto mb-4" />
          <p className="text-foreground-secondary">Nenhum projeto cadastrado</p>
          <p className="text-sm text-foreground-tertiary mt-1">
            Cadastre seus projetos para enriquecer as análises da IA
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {projects.map((project) => {
            const isExpanded = expandedProject === project.id
            const importance = importanceLabels[project.importance_level]
            const status = statusLabels[project.status]
            
            return (
              <div 
                key={project.id}
                className="card-hover group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium text-foreground">{project.name}</h3>
                      {project.code && (
                        <span className="text-xs text-foreground-tertiary">
                          ({project.code})
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className={`badge ${importance.color}`}>
                        {importance.label}
                      </span>
                      <span className={`badge ${status.color}`}>
                        {status.label}
                      </span>
                      {project.tags?.map((tag) => (
                        <span key={tag} className="badge badge-secondary">
                          {tag}
                        </span>
                      ))}
                    </div>
                    
                    {isExpanded && (
                      <div className="mt-4 space-y-3 animate-fade-in">
                        {project.description && (
                          <div>
                            <p className="text-xs text-foreground-tertiary mb-1">Descrição</p>
                            <p className="text-sm text-foreground-secondary">{project.description}</p>
                          </div>
                        )}
                        
                        <div>
                          <p className="text-xs text-foreground-tertiary mb-1">Contexto de Negócio</p>
                          <p className="text-sm text-foreground bg-background-tertiary/50 p-3 rounded-lg">
                            {project.business_context}
                          </p>
                        </div>
                        
                        {project.stakeholders?.length > 0 && (
                          <div>
                            <p className="text-xs text-foreground-tertiary mb-1">Stakeholders</p>
                            <div className="flex flex-wrap gap-1">
                              {project.stakeholders.map((s) => (
                                <span key={s} className="badge badge-secondary">
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleExpand(project.id)}
                      className="p-2 text-foreground-tertiary hover:text-foreground 
                               hover:bg-background-tertiary rounded-lg transition-colors"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </button>
                    <button
                      onClick={() => handleEdit(project)}
                      className="p-2 text-foreground-tertiary hover:text-accent 
                               hover:bg-accent/10 rounded-lg transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(project.id)}
                      disabled={deleteProject.isLoading}
                      className="p-2 text-foreground-tertiary hover:text-error 
                               hover:bg-error/10 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Projects
