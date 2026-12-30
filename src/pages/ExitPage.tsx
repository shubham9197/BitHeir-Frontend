import { useEffect, useState } from 'react'
import { api, snapshotPayload } from '../services/api'
import { useSimulator } from '../hooks/useSimulator'
import { StatCard } from '../components/StatCard'
import { usd } from '../utils/format'

export function ExitPage() {
  const { config, btcPrice, ethPrice, result } = useSimulator()
  const [exit, setExit] = useState<Record<string, unknown> | null>(null)

  useEffect(() => {
    if (result?.exit) {
      setExit(result.exit)
      return
    }
    api.exitPreview(snapshotPayload(config, btcPrice, ethPrice)).then(setExit).catch(() => undefined)
  }, [config, btcPrice, ethPrice, result])

  const conversion = (exit?.conversion || {}) as Record<string, number>
  const lp = (exit?.lp_position || {}) as Record<string, number | string | boolean>

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold text-white">Exit Simulator</h2>
        <p className="mt-2 text-sm text-slate-400">
          Liquidity is removed, fees are collected, volatile tokens are converted to USDC, and collateral is released only after full repayment.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="LP principal value" value={usd(Number(lp.principal_value || 0))} />
        <StatCard label="Fees collected" value={usd(Number(exit?.fees_collected_usd || 0))} />
        <StatCard label="ETH / token0 at exit" value={String(Number(exit?.final_token0 || 0).toFixed(6))} />
        <StatCard label="USDC after conversion" value={usd(conversion.total_usdc)} />
        <StatCard label="Outstanding debt" value={usd(Number(exit?.total_debt_before_exit || 0))} />
        <StatCard
          label="Accrued interest"
          value={usd(Number(result?.accrued_interest ?? exit?.outstanding_interest ?? 0))}
        />
        <StatCard label="Repayment amount" value={usd(Number(exit?.repayment_amount || 0))} />
        <StatCard label="Remaining debt" value={usd(Number(exit?.remaining_debt || 0))} />
        <StatCard label="Additional USDC required" value={usd(Number(exit?.additional_usdc_required || 0))} tone={Number(exit?.additional_usdc_required || 0) > 0 ? 'bad' : 'good'} />
        <StatCard label="Cash returned to user" value={usd(Number(exit?.cash_returned_to_user || 0))} />
        <StatCard label="Exit case" value={String(exit?.case || '—')} />
        <StatCard label="Loan closed" value={exit?.loan_closed ? 'Yes' : 'No'} />
        <StatCard
          label="Collateral release"
          value={String(exit?.collateral_release_status || '—')}
          tone={exit?.collateral_released ? 'good' : 'warn'}
        />
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
        Case A is a profitable exit, Case B is approximately break-even, and Case C leaves a repayment shortfall. In Case C the loan stays open and collateral remains locked.
        Realized fee income is reported separately from unrealized LP value before exit.
      </div>
    </div>
  )
}
