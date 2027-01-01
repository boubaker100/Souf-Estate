// MainCharts.jsx
import { InstallStatsCard } from "../InstallStatsCard"
import { SectionCards } from "./SectionCards"
import { VisitorsChart } from "./VisitorsChart"

export function MainCharts() {
  return (
    <div className="space-y-8">
      <InstallStatsCard />
      <SectionCards />
      <VisitorsChart />
    </div>
  )
}

export default MainCharts;