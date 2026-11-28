import { Routes, Route } from 'react-router-dom'
import Layout from '../components/layout/Layout'
import Overview from '../pages/Overview'
import Monitor from '../pages/Monitor'
import Analytics from '../pages/Analytics'
import RestStops from '../pages/RestStops'
import Settings from '../pages/Settings'
import About from '../pages/About'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Overview />} />
        <Route path="monitor" element={<Monitor />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="rest-stops" element={<RestStops />} />
        <Route path="settings" element={<Settings />} />
        <Route path="about" element={<About />} />
      </Route>
    </Routes>
  )
}
