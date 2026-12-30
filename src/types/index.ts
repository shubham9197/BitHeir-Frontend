export type Strategy = 'HOLD' | 'SINGLE' | 'REINVEST' | 'LOOP'
export type FeeModel = 'gross_lp_income' | 'net_profit' | 'fixed' | 'none'

export interface SimulationConfig {
  btc_quantity: number
  btc_price?: number | null
  collateral_token: string
  network: string
  aave_market: string
  ltv: number
  borrow_amount?: number | null
  borrow_apy: number
  use_historical_apy: boolean
  duration_days: number
  interest_method: 'simple' | 'daily_compound' | 'aave_apr'
  start_date?: string | null
  end_date?: string | null
  uniswap_version: string
  pool_pair: 'ETH/USDC' | 'WBTC/USDC'
  fee_tier: number
  range_width_pct: number
  lower_price?: number | null
  upper_price?: number | null
  eth_allocation_pct: number
  swap_fee_rate: number
  gas_entry_usd: number
  gas_exit_usd: number
  simulated_lp_apr: number
  platform_fee_pct: number
  platform_fee_model: FeeModel
  platform_fixed_fee: number
  strategy: Strategy
  reinvest_pct: number
  loop_max_iterations: number
  loop_min_health_factor: number
  loop_max_ltv: number
}

export interface PricePoint {
  date: string
  close: number
  open: number
  high: number
  low: number
  volume: number
  source: string
  label: string
}

export interface CurvePoint {
  date: string
  btc_price: number
  eth_price: number
  equity: number
  collateral_value?: number
  borrowing_capacity?: number
  loan_balance?: number
  lp_value?: number
  fees_earned?: number
  health_factor?: number | null
  ltv?: number
  in_range?: boolean
  risk_level?: string
}

export interface BacktestResult {
  strategy: string
  start_equity: number
  end_equity: number
  total_return: number
  max_drawdown: number
  sharpe: number | null
  liquidation_events: number
  net_profit_loss: number
  fees_earned?: number
  accrued_interest?: number
  principal?: number
  warnings?: string[]
  curve: CurvePoint[]
  pnl?: Record<string, unknown>
  exit?: Record<string, unknown>
  impermanent_loss?: Record<string, unknown>
  final_liquidation?: Record<string, unknown>
  final_btc_quantity?: number
  final_btc_after_loan?: number
  btc_liquidated?: number
  window?: { start: string; end: string; days: number }
  lp_income_labels?: string[]
  aave_rate_label?: string
  price_label?: string
}

export interface CoverageItem {
  dataset: string
  source: string
  label: string
  start_date: string | null
  end_date: string | null
  row_count: number
  last_updated: string | null
  notes: string
}

export const defaultConfig: SimulationConfig = {
  btc_quantity: 1,
  collateral_token: 'WBTC',
  network: 'ethereum',
  aave_market: 'aave-v3-ethereum',
  ltv: 0.15,
  borrow_apy: 0.05,
  use_historical_apy: true,
  duration_days: 365,
  start_date: null,
  end_date: null,
  interest_method: 'daily_compound',
  uniswap_version: 'v3',
  pool_pair: 'ETH/USDC',
  fee_tier: 0.003,
  range_width_pct: 0.2,
  eth_allocation_pct: 0.5,
  swap_fee_rate: 0.0005,
  gas_entry_usd: 50,
  gas_exit_usd: 40,
  simulated_lp_apr: 0.08,
  platform_fee_pct: 0.01,
  platform_fee_model: 'net_profit',
  platform_fixed_fee: 0,
  strategy: 'SINGLE',
  reinvest_pct: 0.5,
  loop_max_iterations: 8,
  loop_min_health_factor: 2,
  loop_max_ltv: 0.5,
}
