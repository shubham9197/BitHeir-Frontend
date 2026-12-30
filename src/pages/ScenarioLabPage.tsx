import { useMemo, useState } from 'react'
import { api } from '../services/api'
import { useSimulator } from '../hooks/useSimulator'
import { EmptyState } from '../components/EmptyState'
import { StatCard } from '../components/StatCard'
import { BarCompareChart } from '../charts/BarCompareChart'
import { labelClass, num, pct, usd } from '../utils/format'

type LabRow = Record<string, unknown>

function asRows(value: unknown): LabRow[] {
  return Array.isArray(value) ? (value as LabRow[]) : []
}

function text(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

export function ScenarioLabPage() {
  const { config } = useSimulator()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [lab, setLab] = useState<Record<string, unknown> | null>(null)
  const [family, setFamily] = useState('all')
  const [selected, setSelected] = useState<LabRow | null>(null)

  async function run() {
    setBusy(true)
    setError('')
    try {
      const data = await api.lab({ btc_quantity: config.btc_quantity, window_days: 180, strategy: config.strategy === 'HOLD' ? 'SINGLE' : config.strategy })
      setLab(data)
      setSelected(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scenario lab failed')
    } finally {
      setBusy(false)
    }
  }

  const scenarios = asRows(lab?.scenarios)
  const families = useMemo(() => ['all', ...Array.from(new Set(scenarios.map((row) => String(row.family))))], [scenarios])
  const visible = family === 'all' ? scenarios : scenarios.filter((row) => row.family === family)
  const ranking = (lab?.ranking || {}) as Record<string, unknown>
  const answer = (lab?.answer || {}) as Record<string, string>
  const source = (lab?.data_source || {}) as Record<string, string>
  const topProfit = asRows(ranking.top_10_profitable)
  const topLoss = asRows(ranking.top_10_loss_making)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-white">Scenario Testing Lab</h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-400">
            Historical BTC and ETH windows are tested with identical starting capital. Ranking uses calculated net profit.
            Bull markets and high Uniswap volume are not treated as profitable until the backtest finishes.
          </p>
        </div>
        <button onClick={run} disabled={busy} className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950">
          {busy ? 'Running stored historical scenarios…' : 'Run scenario lab'}
        </button>
      </div>
      {error ? <div className="text-sm text-rose-300">{error}</div> : null}
      {!lab ? (
        <EmptyState
          title="No scenario lab results yet"
          body="Run the lab to rank historical bull, bear, sideways, crash, Aave, Uniswap, and combined stress scenarios against HOLD."
        />
      ) : (
        <>
          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-5">
            <div className="text-xs uppercase tracking-[0.16em] text-amber-200">Required answer</div>
            <h3 className="mt-2 text-lg font-semibold text-white">{text(lab.question)}</h3>
            <div className="mt-4 grid gap-3 text-sm text-slate-200">
              <p><span className="text-amber-200">Highest profit:</span> {answer.highest_user_profit}</p>
              <p><span className="text-amber-200">Lowest profit:</span> {answer.lowest_user_profit}</p>
              <p><span className="text-amber-200">Loss:</span> {answer.loss_condition}</p>
              <p><span className="text-amber-200">Liquidation risk:</span> {answer.liquidation_condition}</p>
              <p className="text-slate-400">{answer.note}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className={`rounded-full px-3 py-1 ${labelClass(source.price_label)}`}>Prices {source.price_label} · {source.price_source}</span>
            <span className={`rounded-full px-3 py-1 ${labelClass(source.aave_label)}`}>Aave {source.aave_label}</span>
            <span className={`rounded-full px-3 py-1 ${labelClass(source.uniswap_label)}`}>Uniswap {source.uniswap_label}</span>
            <span className="rounded-full bg-white/5 px-3 py-1 text-slate-300">LP income is labelled on each row: HISTORICAL estimate or SIMULATED</span>
            <span className="rounded-full bg-white/5 px-3 py-1 text-slate-300">{text(lab.scenario_count)} scenarios</span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Highest net profit" value={usd(Number((ranking.highest_net_profit as LabRow | undefined)?.net_profit_loss))} hint={text((ranking.highest_net_profit as LabRow | undefined)?.scenario_name)} tone="good" />
            <StatCard label="Lowest positive profit" value={usd(Number((ranking.lowest_positive_net_profit as LabRow | undefined)?.net_profit_loss))} hint={text((ranking.lowest_positive_net_profit as LabRow | undefined)?.scenario_name)} />
            <StatCard label="Highest net loss" value={usd(Number((ranking.highest_net_loss as LabRow | undefined)?.net_profit_loss))} hint={text((ranking.highest_net_loss as LabRow | undefined)?.scenario_name)} tone="bad" />
            <StatCard label="Highest liquidation risk" value={num(Number((ranking.highest_liquidation_risk as LabRow | undefined)?.min_health_factor))} hint={text((ranking.highest_liquidation_risk as LabRow | undefined)?.scenario_name)} tone="warn" />
            <StatCard label="Best risk-adjusted" value={`Sharpe ${num(Number((ranking.best_risk_adjusted as LabRow | undefined)?.sharpe))}`} hint={text((ranking.best_risk_adjusted as LabRow | undefined)?.scenario_name)} />
            <StatCard label="Break-even count" value={String(asRows(ranking.break_even).length)} hint="Absolute return within 0.50%" />
          </div>

          <BarCompareChart
            data={scenarios.filter((row) => row.family === 'market').map((row) => ({
              name: String(row.scenario_name).replace(' market', '').replace(' period', ''),
              pnl: Number(row.net_profit_loss),
              hold: Number(row.hold_net_profit_loss),
            }))}
            bars={[
              { key: 'pnl', color: '#f59e0b', name: 'BitHeir net P/L' },
              { key: 'hold', color: '#94a3b8', name: 'HOLD net P/L' },
            ]}
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <RankTable title="Top 10 profitable scenarios" rows={topProfit} />
            <RankTable title="Top 10 loss-making scenarios" rows={topLoss} />
          </div>

          <div className="flex flex-wrap gap-2">
            {families.map((item) => (
              <button
                key={item}
                onClick={() => setFamily(item)}
                className={`rounded-full px-3 py-1 text-xs ${family === item ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-300'}`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="min-w-[1600px] w-full text-left text-xs">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  {[
                    'Scenario', 'Dates', 'BTC move', 'ETH move', 'BTC qty', 'USDC borrowed', 'LTV', 'Aave interest',
                    'LP fees', 'IL', 'Gas/swap', 'Platform fee', 'LP value', 'Debt', 'Equity', 'Net P/L', 'Return',
                    'Drawdown', 'Min HF', 'Liquidation', 'Vs HOLD', 'Labels',
                  ].map((heading) => (
                    <th key={heading} className="px-3 py-3 font-medium">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr
                    key={`${row.scenario_name}-${row.date_range}`}
                    className="cursor-pointer border-t border-white/10 hover:bg-white/5"
                    onClick={() => setSelected(row)}
                  >
                    <td className="px-3 py-2 text-white">{text(row.scenario_name)}</td>
                    <td className="px-3 py-2">{text(row.date_range)}</td>
                    <td className="px-3 py-2">{pct(Number(row.btc_price_movement))}</td>
                    <td className="px-3 py-2">{pct(Number(row.eth_price_movement))}</td>
                    <td className="px-3 py-2">{num(Number(row.initial_btc_collateral), 4)}</td>
                    <td className="px-3 py-2">{usd(Number(row.usdc_borrowed))}</td>
                    <td className="px-3 py-2">{pct(Number(row.ltv))}</td>
                    <td className="px-3 py-2">{usd(Number(row.aave_interest))}</td>
                    <td className="px-3 py-2">{usd(Number(row.uniswap_fees_earned))}</td>
                    <td className="px-3 py-2">{usd(Number(row.impermanent_loss))}</td>
                    <td className="px-3 py-2">{usd(Number(row.gas_and_swap_costs))}</td>
                    <td className="px-3 py-2">{usd(Number(row.platform_fee))}</td>
                    <td className="px-3 py-2">{usd(Number(row.final_lp_position_value))}</td>
                    <td className="px-3 py-2">{usd(Number(row.outstanding_debt))}</td>
                    <td className="px-3 py-2">{usd(Number(row.final_user_equity))}</td>
                    <td className={`px-3 py-2 ${Number(row.net_profit_loss) >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{usd(Number(row.net_profit_loss))}</td>
                    <td className="px-3 py-2">{pct(Number(row.return_pct))}</td>
                    <td className="px-3 py-2">{pct(Number(row.max_drawdown))}</td>
                    <td className="px-3 py-2">{num(Number(row.min_health_factor))}</td>
                    <td className="px-3 py-2">{text(row.liquidation_status)}</td>
                    <td className="px-3 py-2">{usd(Number(row.vs_hold))}</td>
                    <td className="px-3 py-2">{text(row.price_label)} / {text(row.aave_rate_label)} / {text(row.lp_income_label)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selected ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h3 className="text-lg font-semibold text-white">{text(selected.scenario_name)}</h3>
              <p className="mt-1 text-sm text-slate-400">{text(selected.date_range)} · {text(selected.outcome)}</p>
              <div className="mt-4 grid gap-3 md:grid-cols-4 text-sm">
                <div>Realized P/L: {usd(Number(selected.realized_profit_loss))}</div>
                <div>Unrealized P/L: {usd(Number(selected.unrealized_profit_loss))}</div>
                <div>Borrowing capacity: {usd(Number(selected.borrowing_capacity))}</div>
                <div>HOLD P/L: {usd(Number(selected.hold_net_profit_loss))}</div>
              </div>
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-300">
                {(Array.isArray(selected.assumptions) ? selected.assumptions : []).map((item) => (
                  <li key={String(item)}>{String(item)}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}

function RankTable({ title, rows }: { title: string; rows: LabRow[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10">
      <div className="bg-white/5 px-4 py-3 text-sm font-medium text-white">{title}</div>
      <table className="w-full text-left text-sm">
        <thead className="text-slate-400">
          <tr>
            <th className="px-4 py-2">Scenario</th>
            <th className="px-4 py-2">Net P/L</th>
            <th className="px-4 py-2">Vs HOLD</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td className="px-4 py-3 text-slate-400" colSpan={3}>No scenarios in this category.</td></tr>
          ) : rows.map((row) => (
            <tr key={`${title}-${row.scenario_name}`} className="border-t border-white/10">
              <td className="px-4 py-2">{text(row.scenario_name)}</td>
              <td className="px-4 py-2">{usd(Number(row.net_profit_loss))}</td>
              <td className="px-4 py-2">{usd(Number(row.vs_hold))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
