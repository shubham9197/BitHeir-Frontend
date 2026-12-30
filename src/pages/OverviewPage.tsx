import { useEffect, useState } from 'react'
import { api, snapshotPayload } from '../services/api'
import { useSimulator } from '../hooks/useSimulator'
import { StatCard } from '../components/StatCard'
import { WarningBanner } from '../components/WarningBanner'
import { labelClass, pct, usd } from '../utils/format'
import type { CoverageItem } from '../types'

export function OverviewPage() {
  const { config, btcPrice, ethPrice, setPrices, result } = useSimulator()
  const [coverage, setCoverage] = useState<CoverageItem[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [disclaimer, setDisclaimer] = useState('')
  const [snapshot, setSnapshot] = useState<Record<string, unknown> | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [btcMeta, setBtcMeta] = useState<{ source?: string; label?: string; date?: string }>({})
  const [ethMeta, setEthMeta] = useState<{ source?: string; label?: string; date?: string }>({})

  async function refresh() {
    setError('')
    const overview = await api.overview()
    setCoverage(overview.coverage)
    setWarnings(overview.warnings)
    setDisclaimer(overview.disclaimer)
    const btc = overview.btc.price || btcPrice
    const eth = overview.eth.price || ethPrice
    setPrices(btc, eth)
    setBtcMeta(overview.btc)
    setEthMeta(overview.eth)
    const snap = await api.snapshot(snapshotPayload(config, btc, eth))
    setSnapshot(snap)
  }

  useEffect(() => {
    refresh().catch((err: Error) => setError(err.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function collect() {
    setBusy(true)
    setError('')
    try {
      await api.collect(10, false)
      await refresh()
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} If this took more than a minute, refresh the page. The hosted server may still have finished updating.`
          : 'Collection failed',
      )
      try {
        await refresh()
      } catch {
        // Keep the collection error if refresh also fails.
      }
    } finally {
      setBusy(false)
    }
  }

  const borrow = (snapshot?.borrow || {}) as Record<string, number>
  const liq = (result?.final_liquidation || snapshot?.liquidation || {}) as Record<string, number | string>
  const pnl = (snapshot?.pnl || {}) as Record<string, number>
  const interest = (snapshot?.interest || {}) as Record<string, number>
  const fees = result
    ? { fees_usd: result.fees_earned || 0, label: (result.lp_income_labels || ['HISTORICAL']).join(', ') }
    : ((snapshot?.fees || {}) as Record<string, number | string>)
  const netPnl = result ? result.net_profit_loss : Number(pnl.net_profit_loss || 0)
  const interestValue = result ? Number(result.accrued_interest || 0) : Number(interest.accrued_interest || 0)
  const loanValue = result ? Number(result.principal || borrow.actual_loan_amount || 0) : Number(borrow.actual_loan_amount || 0)
  const collateralValue = result ? Number(result.start_equity || borrow.collateral_value || 0) : Number(borrow.collateral_value || 0)
  const currentLtvValue = result ? Number(liq.current_ltv ?? borrow.current_ltv ?? 0) : Number(borrow.current_ltv || 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-white">Overview Dashboard</h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-400">
            Historical coverage, collateral, borrowing capacity, health factor, and estimated strategy outcome.
          </p>
        </div>
        <button
          onClick={collect}
          disabled={busy}
          className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60"
        >
          {busy ? 'Collecting history… this can take 1–2 minutes' : 'Collect / update historical data'}
        </button>
      </div>

      {error ? <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</div> : null}
      <WarningBanner items={warnings} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="BTC price" value={usd(btcPrice, 0)} hint={`${btcMeta.source || 'unloaded'} · ${btcMeta.label || 'MISSING'}`} />
        <StatCard label="ETH price" value={usd(ethPrice, 0)} hint={`${ethMeta.source || 'unloaded'} · ${ethMeta.label || 'MISSING'}`} />
        <StatCard label="Initial collateral" value={usd(collateralValue)} hint={result ? `From the completed simulation · ${config.btc_quantity} BTC` : `${config.btc_quantity} BTC`} />
        <StatCard label="Borrowed USDC" value={usd(loanValue)} hint={`LTV ${pct(config.ltv)}`} />
        <StatCard label="Current LTV" value={pct(currentLtvValue)} hint={result ? 'From the completed simulation' : undefined} />
        <StatCard
          label="Aave interest (period)"
          value={usd(interestValue)}
          hint={result ? `From the completed simulation · ${String(result.aave_rate_label || 'HISTORICAL')}` : `APY ${pct(Number(interest.apy || config.borrow_apy))} · ${String(interest.label || 'ASSUMED')}`}
        />
        <StatCard label="Estimated LP income" value={usd(Number(fees.fees_usd || 0))} hint={String(fees.label || 'SIMULATED')} tone="warn" />
        <StatCard
          label="Health factor"
          value={liq.health_factor == null ? '∞' : Number(liq.health_factor).toFixed(2)}
          hint={String(liq.risk_level || '')}
          tone={String(liq.risk_level) === 'Safe' ? 'good' : 'warn'}
        />
        <StatCard
          label="Net profit / loss"
          value={usd(netPnl)}
          hint={result ? 'From the completed simulation. Borrowed USDC is not profit.' : 'Unrealized snapshot. Borrowed USDC is not profit.'}
          tone={netPnl >= 0 ? 'good' : 'bad'}
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-slate-400">
            <tr>
              <th className="px-4 py-3">Dataset</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Label</th>
              <th className="px-4 py-3">Coverage</th>
              <th className="px-4 py-3">Rows</th>
              <th className="px-4 py-3">Updated</th>
            </tr>
          </thead>
          <tbody>
            {coverage.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-slate-400" colSpan={6}>
                  No data loaded yet. Collect historical prices to cover approximately 10 years of BTC and ETH.
                </td>
              </tr>
            ) : (
              coverage.map((row) => (
                <tr key={row.dataset} className="border-t border-white/10">
                  <td className="px-4 py-3">{row.dataset}</td>
                  <td className="px-4 py-3">{row.source}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-1 text-xs ${labelClass(row.label)}`}>{row.label}</span>
                  </td>
                  <td className="px-4 py-3">
                    {row.start_date || '—'} → {row.end_date || '—'}
                  </td>
                  <td className="px-4 py-3">{row.row_count}</td>
                  <td className="px-4 py-3">{row.last_updated || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">{disclaimer}</p>
    </div>
  )
}
