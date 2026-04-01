import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { aiApi, analysisApi } from '../services/api'

const AI_KEY = 'ai'
const ANALYSIS_KEY = 'analysis'

export function useProcessEntry() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (entryId) => aiApi.processEntry(entryId).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries(['entries'])
      queryClient.invalidateQueries(['metrics'])
      queryClient.invalidateQueries([ANALYSIS_KEY])
    },
  })
}

export function useProcessPending() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: () => aiApi.processPending().then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries(['entries'])
      queryClient.invalidateQueries(['metrics'])
      queryClient.invalidateQueries([AI_KEY, 'batch-status'])
    },
  })
}

export function useBatchStatus() {
  return useQuery({
    queryKey: [AI_KEY, 'batch-status'],
    queryFn: () => aiApi.getBatchStatus().then(res => res.data),
  })
}

export function useAIPreview() {
  return useMutation({
    mutationFn: (content) => aiApi.preview(content).then(res => res.data),
  })
}

export function useAnalysis(periodId, type) {
  return useQuery({
    queryKey: [ANALYSIS_KEY, periodId, type],
    queryFn: () => analysisApi.getPeriodAnalysis(periodId, type).then(res => res.data),
    enabled: !!periodId,
  })
}

export function useGenerateMonthly() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ periodId, data }) => analysisApi.generateMonthly(periodId, data).then(res => res.data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries([ANALYSIS_KEY, variables.periodId])
    },
  })
}

export function useGenerateFinal() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (periodId) => analysisApi.generateFinal(periodId).then(res => res.data),
    onSuccess: (_, periodId) => {
      queryClient.invalidateQueries([ANALYSIS_KEY, periodId, 'final'])
    },
  })
}

export function useGenerateCustom() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ periodId, data }) => analysisApi.generateCustom(periodId, data).then(res => res.data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries([ANALYSIS_KEY, variables.periodId, 'custom'])
    },
  })
}

export function useCustomReports(periodId) {
  return useQuery({
    queryKey: [ANALYSIS_KEY, periodId, 'custom'],
    queryFn: () => analysisApi.getCustomReports(periodId).then(res => res.data),
    enabled: !!periodId,
  })
}

export function useFinalAnalysis(periodId) {
  return useQuery({
    queryKey: [ANALYSIS_KEY, periodId, 'final'],
    queryFn: () => analysisApi.getFinal(periodId).then(res => res.data),
    enabled: !!periodId,
  })
}

export function useInsights(periodId) {
  return useQuery({
    queryKey: [ANALYSIS_KEY, periodId, 'insights'],
    queryFn: () => analysisApi.getInsights(periodId).then(res => res.data),
    enabled: !!periodId,
  })
}
