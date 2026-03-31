import { Moon, Sun, Menu } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import './Topbar.css'

const roleColors = {
  admin:   '#a78bfa',
  faculty: '#34d399',
  student: '#60a5fa',
}

export default function Topbar({ onMenuClick, pageTitle }) {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const color = roleColors[user?.role]

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="topbar-menu-btn" onClick={onMenuClick}>
          <Menu size={20} />
        </button>
        {pageTitle && <h1 className="topbar-title">{pageTitle}</h1>}
      </div>

      <div className="topbar-right">
        {/* Theme toggle */}
        <button
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="topbar-user">
          <div className="topbar-role-pill" style={{ background: `${color}22`, color, border: `1px solid ${color}44` }}>
            {user?.role?.toUpperCase()}
          </div>
          <div className="topbar-avatar" style={{ background: `linear-gradient(135deg, ${color}44, ${color}22)`, border: `1px solid ${color}44` }}>
            <span style={{ color }}>{user?.name?.charAt(0)?.toUpperCase()}</span>
          </div>
          <div className="topbar-name">{user?.name}</div>
        </div>
      </div>
    </header>
  )
}
