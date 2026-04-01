import { useQuery, useQueryClient } from '@tanstack/react-query'
import { metricsApi } from '../services/api'

const METRICS_KEY = 'metrics'

export function useDashboard(periodId) {
  return useQuery({
    queryKey: [METRICS_KEY, 'dashboard', periodId],
    queryFn: () => metricsApi.getDashboard(periodId).then(res => res.data),
  })
}

export function usePeriodMetrics(periodId, params = {}) {
  return useQuery({
    queryKey: [METRICS_KEY, 'period', periodId, params],
    queryFn: () => metricsApi.getPeriodMetrics(periodId, params).then(res => res.data),
    enabled: !!periodId,
  })
}

export function useMetricsTimeline(periodId, params = {}) {
  return useQuery({
    queryKey: [METRICS_KEY, 'timeline', periodId, params],
    queryFn: () => metricsApi.getTimeline(periodId, params).then(res => res.data),
    enabled: !!periodId,
  })
}

export function useMetricsByType(periodId) {
  return useQuery({
    queryKey: [METRICS_KEY, 'by-type', periodId],
    queryFn: () => metricsApi.getByType(periodId).then(res => res.data),
    enabled: !!periodId,
  })
}

export function useMetricsComparison(periodId, params = {}) {
  return useQuery({
    queryKey: [METRICS_KEY, 'comparison', periodId, params],
    queryFn: () => metricsApi.getComparison(periodId, params).then(res => res.data),
    enabled: !!periodId,
  })
}

export function useGlobalMetrics() {
  return useQuery({
    queryKey: [METRICS_KEY, 'global'],
    queryFn: () => metricsApi.getGlobal().then(res => res.data),
  })
}
