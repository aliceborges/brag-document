import { createContext, useContext, useState, useCallback } from 'react'
import { usePeriods } from '../hooks/usePeriods'

const PeriodContext = createContext(null)

export function PeriodProvider({ children }) {
  const [selectedPeriodId, setSelectedPeriodId] = useState(null)
  const { data: periodsData, isLoading } = usePeriods()
  
  const periods = periodsData?.periods || []
  
  const selectedPeriod = periods.find(p => p.id === selectedPeriodId) || periods[0]
  
  const selectPeriod = useCallback((id) => {
    setSelectedPeriodId(id)
  }, [])
  
  return (
    <PeriodContext.Provider value={{
      periods,
      selectedPeriod,
      selectedPeriodId: selectedPeriod?.id,
      selectPeriod,
      isLoading,
    }}>
      {children}
    </PeriodContext.Provider>
  )
}

export function usePeriodContext() {
  const context = useContext(PeriodContext)
  if (!context) {
    throw new Error('usePeriodContext must be used within a PeriodProvider')
  }
  return context
}
