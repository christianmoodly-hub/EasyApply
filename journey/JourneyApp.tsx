import { useEffect } from 'react'
import { Link, Route, Routes } from 'react-router-dom'

import { AboutScreen, FundingScreen, PassScreen, PlacesScreen, PlanScreen, ResultsScreen, ShortlistScreen } from './screens/LaterScreens'
import { OptionsScreen } from './screens/OptionsScreen'
import { AccountScreen, ConsentScreen, MarksScreen, StageScreen, StartScreen } from './screens/StartScreens'
import { JourneyFrame } from './ui'

const LINKS = [
  ['/journey/options', 'Options'],
  ['/journey/pass', 'Pass'],
  ['/journey/results', 'Courses'],
  ['/journey/about', 'About you'],
  ['/journey/shortlist', 'Shortlist'],
  ['/journey/places', 'Places'],
  ['/journey/funding', 'Funding'],
  ['/journey/plan', 'Plan'],
] as const

export default function JourneyApp() {
  useEffect(() => {
    document.title = 'ApplyReady · Matric journey'
  }, [])

  return (
    <JourneyFrame>
      <nav className="mb-6 flex gap-3 overflow-x-auto pb-2 text-sm font-bold" aria-label="Journey">
        {LINKS.map(([href, label]) => (
          <Link key={href} to={href} className="min-h-12 shrink-0 inline-flex items-center text-amber underline decoration-2 underline-offset-4">
            {label}
          </Link>
        ))}
      </nav>
      <Routes>
        <Route index element={<StartScreen />} />
        <Route path="account" element={<AccountScreen />} />
        <Route path="consent" element={<ConsentScreen />} />
        <Route path="stage" element={<StageScreen />} />
        <Route path="marks" element={<MarksScreen />} />
        <Route path="pass" element={<PassScreen />} />
        <Route path="options" element={<OptionsScreen />} />
        <Route path="results" element={<ResultsScreen />} />
        <Route path="about" element={<AboutScreen />} />
        <Route path="shortlist" element={<ShortlistScreen />} />
        <Route path="places" element={<PlacesScreen />} />
        <Route path="funding" element={<FundingScreen />} />
        <Route path="plan" element={<PlanScreen />} />
      </Routes>
    </JourneyFrame>
  )
}
