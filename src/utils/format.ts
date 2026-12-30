export function usd(value: number | null | undefined, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: digits,
  }).format(value)
}

export function pct(value: number | null | undefined, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return `${(value * 100).toFixed(digits)}%`
}

export function num(value: number | null | undefined, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return value.toLocaleString('en-US', { maximumFractionDigits: digits })
}

export function labelClass(label?: string) {
  if (label === 'HISTORICAL') return 'bg-emerald-500/15 text-emerald-300'
  if (label === 'SIMULATED' || label === 'ASSUMED' || label === 'SAMPLE') return 'bg-amber-500/15 text-amber-300'
  return 'bg-slate-500/15 text-slate-300'
}
