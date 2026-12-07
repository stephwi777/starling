import { Suspense, lazy } from 'react'
import { Navigate, Routes, Route, useLocation } from 'react-router'
import ScrollToTop from './components/ScrollToTop.jsx'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Placeholder from './pages/Placeholder.jsx'
import { hasFooter, isFullScreen } from './fullScreen.js'
import './App.css'



// PAGES

const Contact = lazy(() => import('./pages/Contact.jsx'))
const Credits = lazy(() => import('./pages/Credits.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const Tonight = lazy(() => import('./pages/Tonight.jsx'))
const Calendar = lazy(() => import('./pages/Calendar.jsx'))
const Tools = lazy(() => import('./pages/Tools.jsx'))
const Printables = lazy(() => import('./pages/Printables.jsx'))
const MoonMap = lazy(() => import('./pages/MoonMap.jsx'))
const SunToday = lazy(() => import('./pages/SunToday.jsx'))
const AuroraTool = lazy(() => import('./pages/AuroraTool.jsx'))
const SkyColors = lazy(() => import('./pages/SkyColors.jsx'))
const StarDome = lazy(() => import('./pages/StarDome.jsx'))
const Almanac = lazy(() => import('./pages/Almanac.jsx'))
const PhotoFinder = lazy(() => import('./pages/PhotoFinder.jsx'))
const SolarSystem = lazy(() => import('./pages/SolarSystem.jsx'))
const SkyMap = lazy(() => import('./pages/SkyMap.jsx'))
const Passes = lazy(() => import('./pages/Passes.jsx'))
const Learn = lazy(() => import('./pages/Learn.jsx'))
const MoonPanel = lazy(() => import('./components/moon/MoonPanel.jsx'))
const CloudsPanel = lazy(() => import('./components/clouds/CloudsPanel.jsx'))
const DarknessPanel = lazy(() => import('./components/darkness/DarknessPanel.jsx'))
const SeeingPanel = lazy(() => import('./components/seeing/SeeingPanel.jsx'))
const UpTonightPanel = lazy(() => import('./components/uptonight/UpTonightPanel.jsx'))



// APP

function App() {
  const { pathname } = useLocation()
  const full = isFullScreen(pathname)

  return (
    <>
      <ScrollToTop />
      {!full && <Header />}



      {/* PAGES */}

      <Suspense fallback={<main className="page-loading" aria-busy="true" />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="tonight" element={<Tonight />}>
          <Route path="moon" element={<MoonPanel />} />
          <Route path="clouds" element={<CloudsPanel />} />
          <Route path="darkness" element={<DarknessPanel />} />
          <Route path="seeing" element={<SeeingPanel />} />
          <Route path="up" element={<UpTonightPanel />} />
        </Route>
        <Route path="calendar" element={<Calendar />} />
        <Route path="map" element={<SkyMap />} />
        <Route path="learn" element={<Learn />} />
        <Route path="tools" element={<Tools />} />
        <Route path="tools/printables" element={<Printables />} />
        <Route path="tools/moon-map" element={<MoonMap />} />
        <Route path="tools/sun" element={<SunToday />} />
        <Route path="tools/aurora" element={<AuroraTool />} />
        <Route path="tools/sky-colors" element={<SkyColors />} />
        <Route path="tools/dome" element={<StarDome />} />
        <Route path="tools/phone" element={<Navigate to="/tools/dome" replace />} />
        <Route path="tools/solar-system" element={<SolarSystem />} />
        <Route path="tools/almanac" element={<Almanac />} />
        <Route path="tools/passes" element={<Passes />} />
        <Route path="tools/photo" element={<PhotoFinder />} />
        <Route path="about" element={<About />} />
        <Route path="credits" element={<Credits />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<Placeholder title="Lost in space" text="We couldn’t find that page." />} />
      </Routes>
      </Suspense>



      {/* FOOTER */}

      {hasFooter(pathname) && <Footer />}
    </>
  )
}

export default App
