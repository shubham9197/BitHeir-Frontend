import { NavLink, Outlet } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Coins,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Settings2,
  ShieldAlert,
  FlaskConical,
  FileText,
} from 'lucide-react'

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/configure', label: 'Simulation', icon: Settings2 },
  { to: '/backtest', label: 'Backtesting', icon: Activity },
  { to: '/pnl', label: 'Profit & Loss', icon: BarChart3 },
  { to: '/liquidation', label: 'Liquidation', icon: ShieldAlert },
  { to: '/fees', label: 'Platform Fees', icon: Coins },
  { to: '/exit', label: 'Exit Simulator', icon: LogOut },
  { to: '/compare', label: 'Scenarios', icon: GitCompare },
  { to: '/scenario-lab', label: 'Scenario Lab', icon: FlaskConical },
  { to: '/report', label: 'Client Report', icon: FileText },
]

export function AppLayout() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-white/10 bg-[#08131d]/90 p-5 lg:border-b-0 lg:border-r">
        <div className="mb-8">
          <div className="text-xs uppercase tracking-[0.24em] text-amber-300">BitHeir</div>
          <h1 className="mt-2 text-2xl font-semibold text-white">DeFi Simulator</h1>
          <p className="mt-2 text-sm text-slate-400">BTC collateral, Aave borrowing, Uniswap liquidity. Simulation only.</p>
        </div>
        <nav className="grid gap-1">
          {links.map((link) => {
            const Icon = link.icon
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                    isActive ? 'bg-amber-400/15 text-amber-200' : 'text-slate-300 hover:bg-white/5'
                  }`
                }
              >
                <Icon size={16} />
                {link.label}
              </NavLink>
            )
          })}
        </nav>
      </aside>
      <main className="p-5 lg:p-8">
        <Outlet />
      </main>
    </div>
  )
}
