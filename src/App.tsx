import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { SimulatorProvider } from './hooks/useSimulator'
import { AppLayout } from './layouts/AppLayout'
import { OverviewPage } from './pages/OverviewPage'
import { ConfigurePage } from './pages/ConfigurePage'
import { BacktestPage } from './pages/BacktestPage'
import { PnlPage } from './pages/PnlPage'
import { LiquidationPage } from './pages/LiquidationPage'
import { FeesPage } from './pages/FeesPage'
import { ExitPage } from './pages/ExitPage'
import { ComparePage } from './pages/ComparePage'
import { ScenarioLabPage } from './pages/ScenarioLabPage'
import { ClientReportPage } from './pages/ClientReportPage'

export default function App() {
  return (
    <SimulatorProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/configure" element={<ConfigurePage />} />
            <Route path="/backtest" element={<BacktestPage />} />
            <Route path="/pnl" element={<PnlPage />} />
            <Route path="/liquidation" element={<LiquidationPage />} />
            <Route path="/fees" element={<FeesPage />} />
            <Route path="/exit" element={<ExitPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/scenario-lab" element={<ScenarioLabPage />} />
            <Route path="/report" element={<ClientReportPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SimulatorProvider>
  )
}
