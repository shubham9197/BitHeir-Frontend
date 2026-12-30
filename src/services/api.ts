import type { BacktestResult, CoverageItem, PricePoint, SimulationConfig } from '../types'

const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(text || `Request failed: ${response.status}`)
  }
  return response.json() as Promise<T>
}

export const api = {
  health: () => request<{ status: string; database: Record<string, unknown> }>('/api/health'),
  overview: () =>
    request<{
      btc: { price: number | null; date?: string; source?: string; label?: string }
      eth: { price: number | null; date?: string; source?: string; label?: string }
      coverage: CoverageItem[]
      warnings: string[]
      disclaimer: string
    }>('/api/analytics/overview'),
  coverage: () => request<{ coverage: CoverageItem[]; btc: unknown; eth: unknown; database: unknown }>('/api/data/coverage'),
  collect: (years = 10, force = false) =>
    request<Record<string, unknown>>('/api/data/collect', {
      method: 'POST',
      body: JSON.stringify({ years, force }),
    }),
  prices: (asset: 'BTC' | 'ETH') =>
    request<{ asset: string; count: number; source: string; label: string; start: string; end: string; bars: PricePoint[] }>(
      `/api/data/prices/${asset}`,
    ),
  markets: () => request<Record<string, unknown>>('/api/data/markets'),
  snapshot: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/simulation/snapshot', { method: 'POST', body: JSON.stringify(payload) }),
  run: (config: SimulationConfig) =>
    request<BacktestResult>('/api/simulation/run', { method: 'POST', body: JSON.stringify(config) }),
  clientReport: (btc_quantity = 1) =>
    request<Record<string, unknown>>('/api/scenarios/client-report', {
      method: 'POST',
      body: JSON.stringify({ btc_quantity, window_days: 180, strategy: 'SINGLE' }),
    }),
  lab: (payload: { btc_quantity?: number; window_days?: number; strategy?: string } = {}) =>
    request<Record<string, unknown>>('/api/scenarios/lab', {
      method: 'POST',
      body: JSON.stringify({ btc_quantity: 1, window_days: 180, strategy: 'SINGLE', ...payload }),
    }),
  compare: (config: SimulationConfig) =>
    request<{
      strategies: Record<string, BacktestResult>
      comparison: Array<Record<string, number | string | null>>
      best: Record<string, unknown>
      worst: Record<string, unknown>
    }>('/api/scenarios/compare', { method: 'POST', body: JSON.stringify(config) }),
  stress: (payload: Record<string, unknown>) =>
    request<{ results: Array<Record<string, unknown>>; label: string }>('/api/scenarios/stress', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  fees: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/platform-fees/compare', { method: 'POST', body: JSON.stringify(payload) }),
  exitPreview: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/simulation/exit', { method: 'POST', body: JSON.stringify(payload) }),
  il: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/analytics/impermanent-loss', { method: 'POST', body: JSON.stringify(payload) }),
  liquidationStress: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/analytics/liquidation-stress', { method: 'POST', body: JSON.stringify(payload) }),
}

export function snapshotPayload(config: SimulationConfig, btcPrice: number, ethPrice: number): Record<string, unknown> {
  return {
    btc_quantity: config.btc_quantity,
    btc_price: config.btc_price || btcPrice,
    eth_price: ethPrice,
    ltv: config.ltv,
    borrow_amount: config.borrow_amount,
    borrow_apy: config.borrow_apy,
    duration_days: config.duration_days,
    range_width_pct: config.range_width_pct,
    fee_tier: config.fee_tier,
    platform_fee_pct: config.platform_fee_pct,
    platform_fee_model: config.platform_fee_model,
    simulated_lp_apr: config.simulated_lp_apr,
    gas_entry_usd: config.gas_entry_usd,
    gas_exit_usd: config.gas_exit_usd,
  }
}
