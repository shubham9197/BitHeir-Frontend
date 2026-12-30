import { useState } from 'react'
import { api } from '../services/api'
import { EmptyState } from '../components/EmptyState'
import { StatCard } from '../components/StatCard'
import { pct, usd } from '../utils/format'

type ReportRow = {
  strategy: string
  strategy_label?: string
  starting_btc: number
  income_earned: number
  costs_paid: number
  final_btc: number
  more_btc_than_hold: boolean
  loan_cleared: boolean
  remaining_debt?: number
  btc_liquidated?: number
}

type LoanCase = {
  ltv: number
  single: ReportRow | null
  loop: ReportRow | null
}

type MarketCase = {
  id: string
  label: string
  plain: string
  start: string
  end: string
  btc_start?: number | null
  btc_end?: number | null
  btc_return?: number | null
  eth_start?: number | null
  eth_end?: number | null
  hold: ReportRow
  loans: LoanCase[]
  answer: string
}

function strategyName(row: ReportRow | null) {
  if (!row) return '—'
  return row.strategy_label || row.strategy
}

function ResultCell({ row, hold }: { row: ReportRow | null; hold?: boolean }) {
  if (!row) return <td className="px-3 py-2 text-slate-500">—</td>
  return (
    <td className="px-3 py-2 align-top">
      <div className="font-medium text-white">{row.final_btc.toFixed(4)} BTC</div>
      <div className="mt-1 text-xs text-slate-400">Income {usd(row.income_earned)}</div>
      <div className="text-xs text-slate-400">Interest + costs {usd(row.costs_paid)}</div>
      {hold ? (
        <div className="mt-1 text-xs text-slate-400">No loan</div>
      ) : (
        <div className={`mt-1 text-xs ${row.loan_cleared ? 'text-emerald-300' : 'text-amber-300'}`}>
          {row.loan_cleared ? 'Loan closed' : `Loan still open · unpaid ${usd(row.remaining_debt || 0)}`}
        </div>
      )}
      {Number(row.btc_liquidated || 0) > 0 ? (
        <div className="text-xs text-rose-300">BTC sold in liquidation {Number(row.btc_liquidated).toFixed(4)}</div>
      ) : null}
    </td>
  )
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

  const cases = ((report?.cases as MarketCase[]) || [])
  const notes = ((report?.notes as string[]) || [])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-white">Client Report</h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-400">
            This report answers one client question: if the user starts with 1 BTC, does borrowing and using Uniswap
            leave more BTC than simply holding that BTC?
          </p>
        </div>
        <button onClick={run} disabled={busy} className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950">
          {busy ? 'Building report from stored history…' : 'Build client report'}
        </button>
      </div>
      {error ? <div className="text-sm text-rose-300">{error}</div> : null}
      {!report ? (
        <EmptyState title="No report yet" body="Collect historical data, then build the client report." />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Client question" value="More BTC than holding?" hint={String(report.question || '')} />
            <StatCard label="Borrow cases that beat holding" value={String(report.summary || '—')} tone="warn" />
            <StatCard label="Starting BTC in every case" value={Number(report.btc_quantity || 1).toFixed(4)} hint="Same starting amount for HOLD, borrow once, and loop" />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-xs uppercase tracking-[0.16em] text-amber-200">Only holding BTC</div>
              <p className="mt-2 text-sm text-slate-300">Keep the starting BTC. No loan and no Uniswap.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-xs uppercase tracking-[0.16em] text-amber-200">Borrow once</div>
              <p className="mt-2 text-sm text-slate-300">Borrow USDC one time, put it in Uniswap, then try to repay.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-xs uppercase tracking-[0.16em] text-amber-200">Loop</div>
              <p className="mt-2 text-sm text-slate-300">Use Uniswap income to buy more BTC, then borrow again if the loan stays safe.</p>
            </div>
          </div>

          {cases.map((market) => (
            <section key={market.id} className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
              <div>
                <h3 className="text-2xl font-semibold text-white">{market.label}</h3>
                <p className="mt-1 text-sm text-slate-400">
                  {market.plain}. {market.start} to {market.end}.
                  {market.btc_start != null && market.btc_end != null
                    ? ` BTC moved from ${usd(market.btc_start, 0)} to ${usd(market.btc_end, 0)} (${pct(market.btc_return)}).`
                    : ''}
                </p>
                <p className="mt-2 text-sm text-slate-200">{market.answer}</p>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/10">
                <table className="min-w-[860px] w-full text-left text-sm">
                  <thead className="bg-white/5 text-slate-400">
                    <tr>
                      <th className="px-3 py-3">Loan level</th>
                      <th className="px-3 py-3">Only holding BTC</th>
                      <th className="px-3 py-3">Borrow once</th>
                      <th className="px-3 py-3">Loop</th>
                      <th className="px-3 py-3">More BTC than holding?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {market.loans.map((loan) => (
                      <tr key={`${market.id}-${loan.ltv}`} className="border-t border-white/10">
                        <td className="px-3 py-2 align-top text-white">{pct(loan.ltv)}</td>
                        <ResultCell row={market.hold} hold />
                        <ResultCell row={loan.single} />
                        <ResultCell row={loan.loop} />
                        <td className="px-3 py-2 align-top">
                          <div className={loan.single?.more_btc_than_hold ? 'text-emerald-300' : 'text-rose-300'}>
                            Borrow once: {loan.single?.more_btc_than_hold ? 'Yes' : 'No'}
                          </div>
                          <div className={loan.loop?.more_btc_than_hold ? 'text-emerald-300' : 'text-rose-300'}>
                            Loop: {loan.loop?.more_btc_than_hold ? 'Yes' : 'No'}
                          </div>
                          <div className="mt-2 text-xs text-slate-400">
                            Holding finished with {market.hold.final_btc.toFixed(4)} BTC
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/10">
                <table className="min-w-[860px] w-full text-left text-sm">
                  <thead className="bg-white/5 text-slate-400">
                    <tr>
                      <th className="px-3 py-3">Option</th>
                      <th className="px-3 py-3">Start BTC</th>
                      <th className="px-3 py-3">Income earned</th>
                      <th className="px-3 py-3">Interest and costs</th>
                      <th className="px-3 py-3">Final BTC</th>
                      <th className="px-3 py-3">More BTC than holding?</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-white/10">
                      <td className="px-3 py-2 text-white">Only holding BTC</td>
                      <td className="px-3 py-2">{market.hold.starting_btc.toFixed(4)}</td>
                      <td className="px-3 py-2">{usd(market.hold.income_earned)}</td>
                      <td className="px-3 py-2">{usd(market.hold.costs_paid)}</td>
                      <td className="px-3 py-2">{market.hold.final_btc.toFixed(4)}</td>
                      <td className="px-3 py-2">Benchmark</td>
                    </tr>
                    {market.loans.flatMap((loan) =>
                      [loan.single, loan.loop].filter(Boolean).map((row) => (
                        <tr key={`${market.id}-${row!.strategy}-${loan.ltv}`} className="border-t border-white/10">
                          <td className="px-3 py-2 text-white">
                            {strategyName(row)} at {pct(loan.ltv)}
                          </td>
                          <td className="px-3 py-2">{row!.starting_btc.toFixed(4)}</td>
                          <td className="px-3 py-2">{usd(row!.income_earned)}</td>
                          <td className="px-3 py-2">{usd(row!.costs_paid)}</td>
                          <td className="px-3 py-2">{row!.final_btc.toFixed(4)}</td>
                          <td className={`px-3 py-2 ${row!.more_btc_than_hold ? 'text-emerald-300' : 'text-rose-300'}`}>
                            {row!.more_btc_than_hold ? 'Yes' : 'No'}
                          </td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
            {notes.map((note) => (
              <p key={note} className="mt-1 first:mt-0">
                {note}
              </p>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
