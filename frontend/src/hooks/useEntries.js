import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { entriesApi } from '../services/api'

const ENTRIES_KEY = 'entries'

export function useEntries(params = {}) {
  return useQuery({
    queryKey: [ENTRIES_KEY, params],
    queryFn: () => entriesApi.list(params).then(res => res.data),
  })
}

export function useEntry(id) {
  return useQuery({
    queryKey: [ENTRIES_KEY, id],
    queryFn: () => entriesApi.get(id).then(res => res.data),
    enabled: !!id,
  })
}

export function useTodayEntry() {
  return useQuery({
    queryKey: [ENTRIES_KEY, 'today'],
    queryFn: () => entriesApi.getToday().then(res => res.data),
  })
}

export function useCreateEntry() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data) => entriesApi.create(data).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries([ENTRIES_KEY])
      queryClient.invalidateQueries(['metrics'])
      queryClient.invalidateQueries(['analysis'])
    },
  })
}

export function useUpdateEntry() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, data }) => entriesApi.update(id, data).then(res => res.data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries([ENTRIES_KEY])
      queryClient.invalidateQueries([ENTRIES_KEY, variables.id])
      queryClient.invalidateQueries(['metrics'])
      queryClient.invalidateQueries(['analysis'])
    },
  })
}

export function useDeleteEntry() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (id) => entriesApi.delete(id).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries([ENTRIES_KEY])
      queryClient.invalidateQueries(['metrics'])
    },
  })
}

export function useSearchEntries(q) {
  return useQuery({
    queryKey: [ENTRIES_KEY, 'search', q],
    queryFn: () => entriesApi.search(q).then(res => res.data),
    enabled: q && q.length >= 2,
  })
}
