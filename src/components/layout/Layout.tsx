import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Camera, BarChart3, MapPin, Settings, Info } from 'lucide-react'

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/monitor', label: 'Monitor', icon: Camera },
  { to: '/analytics', label: 'Journeys', icon: BarChart3 },
  { to: '/rest-stops', label: 'Rest stops', icon: MapPin },
  { to: '/settings', label: 'Safety', icon: Settings },
  { to: '/about', label: 'About', icon: Info },
]

export default function Layout() {
  return (
    <div className="min-h-screen md:flex">
      <nav className="fixed bottom-0 inset-x-0 z-10 flex bg-bg2/90 backdrop-blur border-t border-white/10 md:static md:w-52 md:flex-col md:border-t-0 md:border-r md:p-3 md:h-screen">
        <div className="hidden md:block font-head font-bold text-lg p-3">
          Drive<span className="text-cyan">Guard</span> AI
        </div>
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex-1 md:flex-none flex flex-col md:flex-row items-center gap-1 md:gap-3 p-2 md:px-3 md:py-2.5 rounded-xl text-xs md:text-sm ${isActive ? 'text-cyan bg-bg/60' : 'text-muted'}`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
      <main className="flex-1 p-5 pb-24 md:pb-5 max-w-5xl">
        <Outlet />
      </main>
    </div>
  )
}
