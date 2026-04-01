import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { periodsApi } from '../services/api'

const PERIODS_KEY = 'periods'

export function usePeriods() {
  return useQuery({
    queryKey: [PERIODS_KEY],
    queryFn: () => periodsApi.list().then(res => res.data),
  })
}

export function usePeriod(id) {
  return useQuery({
    queryKey: [PERIODS_KEY, id],
    queryFn: () => periodsApi.get(id).then(res => res.data),
    enabled: !!id,
  })
}

export function useCreatePeriod() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data) => periodsApi.create(data).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries([PERIODS_KEY])
    },
  })
}

export function useUpdatePeriod() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, data }) => periodsApi.update(id, data).then(res => res.data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries([PERIODS_KEY])
      queryClient.invalidateQueries([PERIODS_KEY, variables.id])
    },
  })
}

export function useDeletePeriod() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (id) => periodsApi.delete(id).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries([PERIODS_KEY])
    },
  })
}

export function usePeriodTimeline(id) {
  return useQuery({
    queryKey: [PERIODS_KEY, id, 'timeline'],
    queryFn: () => periodsApi.getTimeline(id).then(res => res.data),
    enabled: !!id,
  })
}
