import { useSimulator } from '../hooks/useSimulator'
import { EmptyState } from '../components/EmptyState'
import { StatCard } from '../components/StatCard'
import { PriceChart } from '../charts/PriceChart'
import { usd } from '../utils/format'

export function PnlPage() {
  const { result } = useSimulator()
  if (!result) {
    return <EmptyState title="No P&L yet" body="Run a simulation to calculate income, interest, costs, platform fee, and net result." />
  }
  const pnl = (result.pnl || {}) as Record<string, number>
  const il = (result.impermanent_loss || {}) as Record<string, number>
  const curve = result.curve.map((point) => ({
    date: point.date,
    cumulative: point.equity - result.start_equity,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold text-white">Profit and Loss Analysis</h2>
        <p className="mt-2 text-sm text-slate-400">
          Impermanent loss is shown for analysis and is already reflected in LP position value. It is not deducted twice.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Gross LP income" value={usd(pnl.gross_lp_income ?? result.fees_earned)} />
        <StatCard label="Aave interest" value={usd(pnl.total_borrowing_interest ?? result.accrued_interest)} tone="bad" />
        <StatCard label="Impermanent loss" value={usd(il.impermanent_loss_usd)} hint="Informational; not double-counted" />
        <StatCard label="Gas and swap costs" value={usd((pnl.gas_and_swap_costs || 0) + (pnl.other_costs || 0))} />
        <StatCard label="Platform fee" value={usd(pnl.platform_fee)} />
        <StatCard label="Net user profit / loss" value={usd(result.net_profit_loss)} tone={result.net_profit_loss >= 0 ? 'good' : 'bad'} />
      </div>
      <PriceChart data={curve} lines={[{ key: 'cumulative', color: '#34d399', name: 'Cumulative P/L vs start equity' }]} />
    </div>
  )
}
