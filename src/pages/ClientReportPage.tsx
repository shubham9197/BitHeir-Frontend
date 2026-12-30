import { useState } from 'react'
import { api } from '../services/api'
import { EmptyState } from '../components/EmptyState'
import { pct, usd } from '../utils/format'

type ReportRow = {
  market_label: string
  ltv: number | null
  strategy: string
  starting_btc: number
  income_earned: number
  interest_paid: number
  costs_paid: number
  final_btc: number
  more_btc_than_hold: boolean
  loan_cleared: boolean
  liquidation_events: number
}

export function ClientReportPage() {
  const [report, setReport] = useState<Record<string, unknown> | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run() {
    setBusy(true)
    setError('')
    try {
      setReport(await api.clientReport(1))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report failed')
    } finally {
      setBusy(false)
    }
  }

  const rows = ((report?.rows as ReportRow[]) || [])
  const answers = ((report?.answers as Array<Record<string, unknown>>) || [])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-white">Client Report</h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-400">
            HOLD, borrow once, and LOOP are compared in a good, bad, and flat market at 30%, 35%, and 40% loan levels.
            The last column answers whether the user ended with more BTC than holding.
          </p>
        </div>
        <button onClick={run} disabled={busy} className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950">
          {busy ? 'Building report…' : 'Build client report'}
        </button>
      </div>
      {error ? <div className="text-sm text-rose-300">{error}</div> : null}
      {!report ? (
        <EmptyState title="No report yet" body="Collect historical data, then build the client report." />
      ) : (
        <>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">{String(report.summary || '')}</div>
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  <th className="px-4 py-3">Market</th>
                  <th className="px-4 py-3">Loan</th>
                  <th className="px-4 py-3">Strategy</th>
                  <th className="px-4 py-3">Start BTC</th>
                  <th className="px-4 py-3">Income</th>
                  <th className="px-4 py-3">Interest + costs</th>
                  <th className="px-4 py-3">Final BTC</th>
                  <th className="px-4 py-3">More BTC than HOLD?</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={`${row.market_label}-${row.strategy}-${row.ltv}-${idx}`} className="border-t border-white/10">
                    <td className="px-4 py-3">{row.market_label}</td>
                    <td className="px-4 py-3">{row.ltv == null ? '—' : pct(row.ltv)}</td>
                    <td className="px-4 py-3">{row.strategy}</td>
                    <td className="px-4 py-3">{row.starting_btc.toFixed(4)}</td>
                    <td className="px-4 py-3">{usd(row.income_earned)}</td>
                    <td className="px-4 py-3">{usd(row.costs_paid)}</td>
                    <td className="px-4 py-3">{row.final_btc.toFixed(4)}</td>
                    <td className="px-4 py-3">{row.strategy === 'HOLD' ? 'Benchmark' : row.more_btc_than_hold ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-2">
            {answers.map((answer, idx) => (
              <p key={idx} className="text-sm text-slate-300">
                {String(answer.plain)}
              </p>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
