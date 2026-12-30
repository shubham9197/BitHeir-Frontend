import { useEffect, useState } from 'react'
import { api, snapshotPayload } from '../services/api'
import { useSimulator } from '../hooks/useSimulator'
import { BarCompareChart } from '../charts/BarCompareChart'
import { WarningBanner } from '../components/WarningBanner'
import { usd } from '../utils/format'

export function FeesPage() {
  const { config, btcPrice, ethPrice, result } = useSimulator()
  const [data, setData] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const payload = snapshotPayload(config, btcPrice, ethPrice)
    if (result?.fees_earned != null) {
      payload.gross_lp_income = result.fees_earned
      payload.aave_interest = result.accrued_interest
      const pnl = (result.pnl || {}) as Record<string, number>
      payload.gas_and_swap_costs = (pnl.gas_and_swap_costs || 0) + (pnl.other_costs || 0)
    }
    api
      .fees(payload)
      .then(setData)
      .catch((err: Error) => setError(err.message))
  }, [config, btcPrice, ethPrice, result])

  const rows = ((data?.rows as Array<Record<string, unknown>>) || []).filter((row) => row.fee_model === 'net_profit' || row.fee_model === 'none')
  const chart = rows.map((row) => ({
    name: row.fee_model === 'none' ? '0%' : `${Number(row.fee_pct) * 100}%`,
    platform: Number(row.platform_revenue || 0),
    user: Number(row.user_net_profit || 0),
  }))
  const assumptions = (data?.assumptions || {}) as Record<string, unknown>

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold text-white">Platform Fee Analysis</h2>
        <p className="mt-2 text-sm text-slate-400">
          Comparison only. No fee is recommended automatically. Profit-based fees are not charged when eligible profit is not positive.
        </p>
      </div>
      {error ? <div className="text-sm text-rose-300">{error}</div> : null}
      <WarningBanner items={[String(assumptions.note || 'LP income used in this comparison may be SIMULATED.')]} />
      <BarCompareChart
        data={chart}
        bars={[
          { key: 'platform', color: '#f59e0b', name: 'Platform revenue' },
          { key: 'user', color: '#34d399', name: 'User net profit' },
        ]}
      />
      <div className="overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-slate-400">
            <tr>
              <th className="px-4 py-3">Model</th>
              <th className="px-4 py-3">Fee</th>
              <th className="px-4 py-3">Gross LP</th>
              <th className="px-4 py-3">Interest</th>
              <th className="px-4 py-3">Eligible profit</th>
              <th className="px-4 py-3">Platform fee</th>
              <th className="px-4 py-3">User net</th>
              <th className="px-4 py-3">Flag</th>
            </tr>
          </thead>
          <tbody>
            {((data?.rows as Array<Record<string, unknown>>) || []).map((row, idx) => (
              <tr key={`${row.fee_model}-${row.fee_pct}-${idx}`} className="border-t border-white/10">
                <td className="px-4 py-3">{String(row.fee_model)}</td>
                <td className="px-4 py-3">{row.fee_model === 'fixed' ? 'fixed' : `${Number(row.fee_pct) * 100}%`}</td>
                <td className="px-4 py-3">{usd(Number(row.gross_lp_income))}</td>
                <td className="px-4 py-3">{usd(Number(row.aave_interest))}</td>
                <td className="px-4 py-3">{usd(Number(row.eligible_net_profit))}</td>
                <td className="px-4 py-3">{usd(Number(row.platform_fee))}</td>
                <td className="px-4 py-3">{usd(Number(row.user_net_profit))}</td>
                <td className="px-4 py-3">{row.unfair_result ? 'Unfair if charged' : row.no_user_profit ? 'No user profit' : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
