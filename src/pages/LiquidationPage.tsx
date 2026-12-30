import { useEffect, useState } from 'react'
import { api, snapshotPayload } from '../services/api'
import { useSimulator } from '../hooks/useSimulator'
import { EmptyState } from '../components/EmptyState'
import { PriceChart } from '../charts/PriceChart'
import { StatCard } from '../components/StatCard'
import { usd } from '../utils/format'

export function LiquidationPage() {
  const { result, config, btcPrice, ethPrice } = useSimulator()
  const [stress, setStress] = useState<Array<Record<string, unknown>>>([])

  useEffect(() => {
    api
      .liquidationStress(snapshotPayload(config, btcPrice, ethPrice))
      .then((res) => setStress((res.scenarios as Array<Record<string, unknown>>) || []))
      .catch(() => undefined)
  }, [config, btcPrice, ethPrice])

  const last = (result?.final_liquidation || {}) as Record<string, number | string | boolean>
  const curve = result?.curve || []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold text-white">Liquidation Risk</h2>
        <p className="mt-2 text-sm text-slate-400">
          Health Factor = (Collateral Value × Liquidation Threshold) / Total Debt. Dashboard bands are alerts, not a replacement for Aave rules.
        </p>
      </div>
      {!result ? (
        <EmptyState title="Run a simulation first" body="The health-factor path is produced by the historical backtest." />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard label="Health factor" value={last.health_factor == null ? '—' : Number(last.health_factor).toFixed(2)} />
            <StatCard label="Risk level" value={String(last.risk_level || '—')} tone={last.alert ? 'warn' : 'good'} />
            <StatCard label="Additional collateral" value={usd(Number(last.additional_collateral_usd || 0))} />
            <StatCard label="Repayment to restore HF" value={usd(Number(last.repayment_required || 0))} />
          </div>
          {last.alert ? (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-100">
              Position risk alert: health factor is in a warning or liquidation band.
            </div>
          ) : null}
          <PriceChart
            data={curve}
            lines={[
              { key: 'health_factor', color: '#f59e0b', name: 'Health factor' },
              { key: 'ltv', color: '#fb7185', name: 'LTV' },
            ]}
          />
          <PriceChart data={curve} lines={[{ key: 'btc_price', color: '#38bdf8', name: 'BTC price' }]} />
        </>
      )}
      <div className="overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-slate-400">
            <tr>
              <th className="px-4 py-3">BTC shock</th>
              <th className="px-4 py-3">New price</th>
              <th className="px-4 py-3">HF</th>
              <th className="px-4 py-3">Risk</th>
              <th className="px-4 py-3">Add. collateral</th>
              <th className="px-4 py-3">Repay to restore</th>
            </tr>
          </thead>
          <tbody>
            {stress.map((row) => (
              <tr key={String(row.btc_move_pct)} className="border-t border-white/10">
                <td className="px-4 py-3">{`${Number(row.btc_move_pct) * 100}%`}</td>
                <td className="px-4 py-3">{usd(Number(row.new_btc_price || row.btc_price))}</td>
                <td className="px-4 py-3">{row.health_factor == null ? '—' : Number(row.health_factor).toFixed(2)}</td>
                <td className="px-4 py-3">{String(row.risk_level)}</td>
                <td className="px-4 py-3">{usd(Number(row.additional_collateral_usd || 0))}</td>
                <td className="px-4 py-3">{usd(Number(row.repayment_required || 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
