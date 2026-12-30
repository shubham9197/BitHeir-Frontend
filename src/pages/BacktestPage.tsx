import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { useSimulator } from '../hooks/useSimulator'
import { EmptyState } from '../components/EmptyState'
import { WarningBanner } from '../components/WarningBanner'
import { PriceChart } from '../charts/PriceChart'
import { StatCard } from '../components/StatCard'
import { pct, usd } from '../utils/format'
import type { PricePoint } from '../types'

export function BacktestPage() {
  const { result } = useSimulator()
  const [btc, setBtc] = useState<PricePoint[]>([])
  const [eth, setEth] = useState<PricePoint[]>([])

  useEffect(() => {
    api.prices('BTC').then((res) => setBtc(res.bars)).catch(() => undefined)
    api.prices('ETH').then((res) => setEth(res.bars)).catch(() => undefined)
  }, [])

  const btcChart = btc.map((row) => ({ date: row.date, close: row.close }))
  const ethChart = eth.map((row) => ({ date: row.date, close: row.close }))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold text-white">Historical Backtesting</h2>
        <p className="mt-2 text-sm text-slate-400">
          BTC and ETH history use the stored daily series. Uniswap V3 history is never fabricated before 2021-05-05.
        </p>
      </div>
      <PriceChart data={btcChart} lines={[{ key: 'close', color: '#f59e0b', name: 'BTC USD' }]} />
      <PriceChart data={ethChart} lines={[{ key: 'close', color: '#38bdf8', name: 'ETH USD' }]} />

      {!result ? (
        <EmptyState title="No simulation yet" body="Configure inputs and run a simulation to see collateral, loan balance, and LP income." />
      ) : (
        <>
          <WarningBanner items={result.warnings || []} />
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard label="Window" value={`${result.window?.start || '—'} → ${result.window?.end || '—'}`} />
            <StatCard label="Total return" value={pct(result.total_return)} />
            <StatCard label="Net P/L" value={usd(result.net_profit_loss)} tone={result.net_profit_loss >= 0 ? 'good' : 'bad'} />
            <StatCard label="LP income label" value={(result.lp_income_labels || ['SIMULATED']).join(', ')} tone="warn" />
            <StatCard label="Final BTC" value={(result.final_btc_after_loan ?? result.final_btc_quantity ?? 0).toFixed(4)} hint="BTC left after the loan is cleared" />
            <StatCard label="BTC sold in liquidation" value={(result.btc_liquidated || 0).toFixed(4)} />
          </div>
          <PriceChart
            data={result.curve}
            lines={[
              { key: 'collateral_value', color: '#f59e0b', name: 'Collateral value' },
              { key: 'borrowing_capacity', color: '#a78bfa', name: 'Borrowing capacity' },
              { key: 'loan_balance', color: '#fb7185', name: 'Loan balance' },
              { key: 'lp_value', color: '#34d399', name: 'LP value' },
            ]}
          />
          <PriceChart
            data={result.curve}
            lines={[
              { key: 'fees_earned', color: '#22d3ee', name: 'Cumulative LP fees' },
              { key: 'equity', color: '#f8fafc', name: 'Strategy equity' },
            ]}
          />
        </>
      )}
    </div>
  )
}
