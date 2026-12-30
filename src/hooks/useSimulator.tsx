import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../services/api'
import { defaultConfig, type BacktestResult, type SimulationConfig } from '../types'

const STORAGE_KEY = 'bitheir-simulator-state'

function loadStored(): {
  config: SimulationConfig
  result: BacktestResult | null
  comparison: Record<string, unknown> | null
} {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return { config: defaultConfig, result: null, comparison: null }
    const parsed = JSON.parse(raw) as {
      config?: SimulationConfig
      result?: BacktestResult | null
      comparison?: Record<string, unknown> | null
    }
    return {
      config: parsed.config || defaultConfig,
      result: parsed.result || null,
      comparison: parsed.comparison || null,
    }
  } catch {
    return { config: defaultConfig, result: null, comparison: null }
  }
}

interface SimulatorState {
  config: SimulationConfig
  setConfig: (next: SimulationConfig) => void
  result: BacktestResult | null
  setResult: (result: BacktestResult | null) => void
  comparison: Record<string, unknown> | null
  setComparison: (value: Record<string, unknown> | null) => void
  btcPrice: number
  ethPrice: number
  setPrices: (btc: number, eth: number) => void
}

const SimulatorContext = createContext<SimulatorState | null>(null)

export function SimulatorProvider({ children }: { children: ReactNode }) {
  const stored = loadStored()
  const [config, setConfig] = useState<SimulationConfig>(stored.config)
  const [result, setResult] = useState<BacktestResult | null>(stored.result)
  const [comparison, setComparison] = useState<Record<string, unknown> | null>(stored.comparison)
  const [btcPrice, setBtcPrice] = useState(100000)
  const [ethPrice, setEthPrice] = useState(3500)

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ config, result, comparison }))
  }, [config, result, comparison])

  useEffect(() => {
    api
      .overview()
      .then((overview) => {
        if (overview.btc.price) setBtcPrice(overview.btc.price)
        if (overview.eth.price) setEthPrice(overview.eth.price)
      })
      .catch(() => undefined)
  }, [])

  const value = useMemo(
    () => ({
      config,
      setConfig,
      result,
      setResult,
      comparison,
      setComparison,
      btcPrice,
      ethPrice,
      setPrices: (btc: number, eth: number) => {
        setBtcPrice(btc)
        setEthPrice(eth)
      },
    }),
    [config, result, comparison, btcPrice, ethPrice],
  )

  return <SimulatorContext.Provider value={value}>{children}</SimulatorContext.Provider>
}

export function useSimulator() {
  const ctx = useContext(SimulatorContext)
  if (!ctx) throw new Error('useSimulator must be used within SimulatorProvider')
  return ctx
}
