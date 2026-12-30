import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useSimulator } from '../hooks/useSimulator'
import type { FeeModel, SimulationConfig, Strategy } from '../types'

const ltvOptions = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4]
const durations = [
  { label: 'Last month', days: 30 },
  { label: '3 months', days: 91 },
  { label: '6 months', days: 182 },
  { label: '1 year', days: 365 },
  { label: '2 years', days: 730 },
  { label: '5 years', days: 1825 },
  { label: '10 years', days: 3650 },
]
const feeOptions = [0.005, 0.01, 0.02, 0.03, 0.05]

function toIsoDate(value: Date): string {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function shiftIsoDate(value: string, days: number): string {
  const next = parseIsoDate(value)
  next.setDate(next.getDate() + days)
  return toIsoDate(next)
}

function daysBetween(start: string, end: string): number {
  const ms = parseIsoDate(end).getTime() - parseIsoDate(start).getTime()
  return Math.max(1, Math.round(ms / 86_400_000))
}

function withDateWindow(config: SimulationConfig, start: string, end: string): SimulationConfig {
  return {
    ...config,
    start_date: start,
    end_date: end,
    duration_days: daysBetween(start, end),
  }
}

export function ConfigurePage() {
  const { config, setConfig, setResult } = useSimulator()
  const [draft, setDraft] = useState<SimulationConfig>(config)
  const [customLtv, setCustomLtv] = useState('')
  const [customFee, setCustomFee] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [minDate, setMinDate] = useState('')
  const [maxDate, setMaxDate] = useState(toIsoDate(new Date()))
  const navigate = useNavigate()

  useEffect(() => {
    api
      .coverage()
      .then((coverage) => {
        const btc = coverage.coverage.find((row) => row.dataset === 'BTC_PRICE')
        const latest = btc?.end_date || toIsoDate(new Date())
        const earliest = btc?.start_date || ''
        setMaxDate(latest)
        setMinDate(earliest)
        setDraft((prev) => {
          if (prev.start_date && prev.end_date) return prev
          const end = prev.end_date || latest
          const start = prev.start_date || shiftIsoDate(end, -(prev.duration_days || 365))
          return withDateWindow(prev, start < earliest && earliest ? earliest : start, end)
        })
      })
      .catch(() => {
        setDraft((prev) => {
          if (prev.start_date && prev.end_date) return prev
          const end = prev.end_date || toIsoDate(new Date())
          const start = prev.start_date || shiftIsoDate(end, -(prev.duration_days || 365))
          return withDateWindow(prev, start, end)
        })
      })
  }, [])

  function update<K extends keyof SimulationConfig>(key: K, value: SimulationConfig[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  function updateDates(start: string, end: string) {
    setDraft((prev) => withDateWindow(prev, start, end))
  }

  function applyPreset(days: number) {
    const end = draft.end_date || maxDate
    const start = shiftIsoDate(end, -days)
    updateDates(minDate && start < minDate ? minDate : start, end)
  }

  async function run() {
    setBusy(true)
    setError('')
    try {
      if (!draft.start_date || !draft.end_date) {
        throw new Error('Choose a start date and an end date.')
      }
      if (draft.start_date > draft.end_date) {
        throw new Error('Start date must be on or before the end date.')
      }
      const next = withDateWindow(draft, draft.start_date, draft.end_date)
      setConfig(next)
      const result = await api.run(next)
      setResult(result)
      navigate('/backtest')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold text-white">Simulation Configuration</h2>
        <p className="mt-2 text-sm text-slate-400">
          LTV is validated against the selected Aave market maximum. LOOP remains a simulation-only strategy.
        </p>
      </div>
      {error ? <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</div> : null}

      <section className="grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 md:grid-cols-3">
        <Field label="BTC collateral quantity">
          <input type="number" step="0.01" value={draft.btc_quantity} onChange={(e) => update('btc_quantity', Number(e.target.value))} />
        </Field>
        <Field label="Collateral token">
          <select value={draft.collateral_token} onChange={(e) => update('collateral_token', e.target.value)}>
            <option>WBTC</option>
            <option>WETH</option>
          </select>
        </Field>
        <Field label="Network / Aave market">
          <select value={draft.aave_market} onChange={(e) => update('aave_market', e.target.value)}>
            <option value="aave-v3-ethereum">Aave V3 Ethereum</option>
          </select>
        </Field>
        <Field label="LTV">
          <div className="flex flex-wrap gap-2">
            {ltvOptions.map((ltv) => (
              <button
                key={ltv}
                type="button"
                onClick={() => update('ltv', ltv)}
                className={`rounded-lg px-2 py-1 text-xs ${draft.ltv === ltv ? 'bg-amber-400 text-slate-950' : 'bg-white/10'}`}
              >
                {(ltv * 100).toFixed(0)}%
              </button>
            ))}
          </div>
          <input
            className="mt-2"
            placeholder="Custom LTV %"
            value={customLtv}
            onChange={(e) => {
              setCustomLtv(e.target.value)
              if (e.target.value) update('ltv', Number(e.target.value) / 100)
            }}
          />
        </Field>
        <Field label="Borrow APY assumption">
          <PercentInput value={draft.borrow_apy} onChange={(value) => update('borrow_apy', value)} />
          <label className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={draft.use_historical_apy}
              onChange={(e) => update('use_historical_apy', e.target.checked)}
            />
            Use real past Aave rates when available. The % above is only the fallback.
          </label>
        </Field>
        <Field label="Start date">
          <input
            type="date"
            min={minDate || undefined}
            max={draft.end_date || maxDate}
            value={draft.start_date || ''}
            onChange={(e) => updateDates(e.target.value, draft.end_date || maxDate)}
          />
        </Field>
        <Field label="End date">
          <input
            type="date"
            min={draft.start_date || minDate || undefined}
            max={maxDate}
            value={draft.end_date || ''}
            onChange={(e) => updateDates(draft.start_date || e.target.value, e.target.value)}
          />
        </Field>
        <Field label="Date range">
          <div className="flex flex-wrap gap-2">
            {durations.map((item) => (
              <button
                key={item.days}
                type="button"
                onClick={() => applyPreset(item.days)}
                className="rounded-lg bg-white/10 px-2 py-1 text-xs"
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {draft.start_date && draft.end_date
              ? draft.start_date === draft.end_date
                ? `Checking ${draft.start_date} only. The previous day is used as the opening price.`
                : `${draft.duration_days} day${draft.duration_days === 1 ? '' : 's'} selected.`
              : 'Choose any start and end date from the stored history.'}
          </p>
        </Field>
        <Field label="Interest method">
          <select value={draft.interest_method} onChange={(e) => update('interest_method', e.target.value as SimulationConfig['interest_method'])}>
            <option value="daily_compound">Daily compound</option>
            <option value="simple">Simple</option>
            <option value="aave_apr">Aave-style APR</option>
          </select>
        </Field>
        <Field label="Uniswap pool">
          <select value={draft.pool_pair} onChange={(e) => update('pool_pair', e.target.value as SimulationConfig['pool_pair'])}>
            <option>ETH/USDC</option>
            <option>WBTC/USDC</option>
          </select>
        </Field>
        <Field label="Fee tier">
          <select value={draft.fee_tier} onChange={(e) => update('fee_tier', Number(e.target.value))}>
            <option value={0.0005}>0.05%</option>
            <option value={0.003}>0.30%</option>
            <option value={0.01}>1.00%</option>
          </select>
        </Field>
        <Field label="Price range width">
          <PercentInput value={draft.range_width_pct} onChange={(value) => update('range_width_pct', value)} />
        </Field>
        <Field label="Simulated LP APR">
          <PercentInput value={draft.simulated_lp_apr} onChange={(value) => update('simulated_lp_apr', value)} />
        </Field>
        <Field label="Strategy">
          <select value={draft.strategy} onChange={(e) => update('strategy', e.target.value as Strategy)}>
            <option>HOLD</option>
            <option>SINGLE</option>
            <option>REINVEST</option>
            <option>LOOP</option>
          </select>
        </Field>
        <Field label="Platform fee model">
          <select value={draft.platform_fee_model} onChange={(e) => update('platform_fee_model', e.target.value as FeeModel)}>
            <option value="net_profit">Fee on net profit</option>
            <option value="gross_lp_income">Fee on gross LP income</option>
            <option value="fixed">Fixed fee</option>
            <option value="none">No platform fee</option>
          </select>
        </Field>
        <Field label="Platform fee">
          <div className="flex flex-wrap gap-2">
            {feeOptions.map((fee) => (
              <button
                key={fee}
                type="button"
                onClick={() => update('platform_fee_pct', fee)}
                className={`rounded-lg px-2 py-1 text-xs ${draft.platform_fee_pct === fee ? 'bg-amber-400 text-slate-950' : 'bg-white/10'}`}
              >
                {(fee * 100).toFixed(1)}%
              </button>
            ))}
          </div>
          <input
            className="mt-2"
            placeholder="Custom fee %"
            value={customFee}
            onChange={(e) => {
              setCustomFee(e.target.value)
              if (e.target.value) update('platform_fee_pct', Number(e.target.value) / 100)
            }}
          />
        </Field>
      </section>

      <button onClick={run} disabled={busy} className="rounded-xl bg-amber-400 px-5 py-3 font-semibold text-slate-950 disabled:opacity-60">
        {busy ? 'Running simulation…' : 'Run Simulation'}
      </button>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm text-slate-300">
      <span className="mb-2 block text-xs uppercase tracking-[0.14em] text-slate-400">{label}</span>
      <div className="[&_input]:w-full [&_input]:rounded-xl [&_input]:border [&_input]:border-white/10 [&_input]:bg-[#0b1722] [&_input]:px-3 [&_input]:py-2 [&_select]:w-full [&_select]:rounded-xl [&_select]:border [&_select]:border-white/10 [&_select]:bg-[#0b1722] [&_select]:px-3 [&_select]:py-2">
        {children}
      </div>
    </label>
  )
}

function PercentInput({ value, onChange }: { value: number; onChange: (decimal: number) => void }) {
  const display = Number.isFinite(value) ? String(Number((value * 100).toFixed(4))) : ''
  return (
    <div className="relative">
      <input
        type="number"
        step="0.1"
        min="0"
        value={display}
        onChange={(e) => {
          const next = Number(e.target.value)
          onChange(Number.isFinite(next) ? next / 100 : 0)
        }}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
    </div>
  )
}
