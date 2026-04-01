import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { projectsApi } from '../services/api'

const PROJECTS_KEY = 'projects'

export function useProjects(params = {}) {
  return useQuery({
    queryKey: [PROJECTS_KEY, params],
    queryFn: () => projectsApi.list(params).then(res => res.data),
  })
}

export function useProject(id) {
  return useQuery({
    queryKey: [PROJECTS_KEY, id],
    queryFn: () => projectsApi.get(id).then(res => res.data),
    enabled: !!id,
  })
}

export function useActiveProjects() {
  return useQuery({
    queryKey: [PROJECTS_KEY, 'active'],
    queryFn: () => projectsApi.getActive().then(res => res.data),
  })
}

export function useProjectsSummary() {
  return useQuery({
    queryKey: [PROJECTS_KEY, 'summary'],
    queryFn: () => projectsApi.getSummary().then(res => res.data),
  })
}

export function useCreateProject() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data) => projectsApi.create(data).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries([PROJECTS_KEY])
    },
  })
}

export function useUpdateProject() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, data }) => projectsApi.update(id, data).then(res => res.data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries([PROJECTS_KEY])
      queryClient.invalidateQueries([PROJECTS_KEY, variables.id])
    },
  })
}

export function useDeleteProject() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (id) => projectsApi.delete(id).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries([PROJECTS_KEY])
    },
  })
}
