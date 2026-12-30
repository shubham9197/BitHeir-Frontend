import { useState } from 'react'
import { api } from '../services/api'
import { useSimulator } from '../hooks/useSimulator'
import { BarCompareChart } from '../charts/BarCompareChart'
import { PriceChart } from '../charts/PriceChart'
import { EmptyState } from '../components/EmptyState'
import { pct, usd } from '../utils/format'
import type { BacktestResult } from '../types'

export function ComparePage() {
  const { config, comparison, setComparison } = useSimulator()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run() {
    setBusy(true)
    setError('')
    try {
      const data = await api.compare(config)
      setComparison(data as unknown as Record<string, unknown>)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comparison failed')
    } finally {
      setBusy(false)
    }
  }

  const rows = ((comparison?.comparison as Array<Record<string, number | string | null>>) || [])
  const strategies = (comparison?.strategies || {}) as Record<string, BacktestResult>
  const equityChart =
    strategies.HOLD?.curve.map((point, idx) => ({
      date: point.date,
      HOLD: strategies.HOLD?.curve[idx]?.equity,
      SINGLE: strategies.SINGLE?.curve[idx]?.equity,
      REINVEST: strategies.REINVEST?.curve[idx]?.equity,
      LOOP: strategies.LOOP?.curve[idx]?.equity,
    })) || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-white">Scenario Comparison</h2>
          <p className="mt-2 text-sm text-slate-400">HOLD, SINGLE, REINVEST, and LOOP are compared on the same historical BTC path. LOOP is simulation only.</p>
        </div>
        <button onClick={run} disabled={busy} className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950">
          {busy ? 'Comparing…' : 'Compare strategies'}
        </button>
      </div>
      {error ? <div className="text-sm text-rose-300">{error}</div> : null}
      {!comparison ? (
        <EmptyState title="No comparison yet" body="Collect historical data, then compare the four strategies against HOLD." />
      ) : (
        <>
          <BarCompareChart
            data={rows.map((row) => ({
              name: String(row.strategy),
              equity: Number(row.end_equity),
              pnl: Number(row.net_profit_loss),
            }))}
            bars={[
              { key: 'equity', color: '#38bdf8', name: 'Ending equity' },
              { key: 'pnl', color: '#f59e0b', name: 'Net P/L' },
            ]}
          />
          <PriceChart
            data={equityChart}
            lines={[
              { key: 'HOLD', color: '#94a3b8', name: 'HOLD' },
              { key: 'SINGLE', color: '#f59e0b', name: 'SINGLE' },
              { key: 'REINVEST', color: '#34d399', name: 'REINVEST' },
              { key: 'LOOP', color: '#fb7185', name: 'LOOP' },
            ]}
          />
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  <th className="px-4 py-3">Strategy</th>
                  <th className="px-4 py-3">End equity</th>
                  <th className="px-4 py-3">Return</th>
                  <th className="px-4 py-3">Max drawdown</th>
                  <th className="px-4 py-3">Sharpe</th>
                  <th className="px-4 py-3">Liquidations</th>
                  <th className="px-4 py-3">Vs HOLD</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={String(row.strategy)} className="border-t border-white/10">
                    <td className="px-4 py-3">{String(row.strategy)}</td>
                    <td className="px-4 py-3">{usd(Number(row.end_equity))}</td>
                    <td className="px-4 py-3">{pct(Number(row.total_return))}</td>
                    <td className="px-4 py-3">{pct(Number(row.max_drawdown))}</td>
                    <td className="px-4 py-3">{row.sharpe == null ? '—' : Number(row.sharpe).toFixed(2)}</td>
                    <td className="px-4 py-3">{String(row.liquidation_events)}</td>
                    <td className="px-4 py-3">{usd(Number(row.vs_hold))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-xs uppercase tracking-[0.16em] text-slate-400">Best performing</div>
              <div className="mt-2 text-xl">{String((comparison.best as Record<string, unknown>)?.strategy)}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-xs uppercase tracking-[0.16em] text-slate-400">Worst performing</div>
              <div className="mt-2 text-xl">{String((comparison.worst as Record<string, unknown>)?.strategy)}</div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
