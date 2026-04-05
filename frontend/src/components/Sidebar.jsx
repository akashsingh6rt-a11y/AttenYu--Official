import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Users, CalendarDays, ClipboardList,
  BarChart3, GraduationCap, BookOpen, CheckSquare,
  FileText, Bell, LogOut, X, ChevronRight, Radio
} from 'lucide-react'
import './Sidebar.css'

const navConfig = {
  admin: [
    { label: 'Dashboard',    icon: LayoutDashboard,  to: '/admin' },
    { label: 'Students',     icon: Users,             to: '/admin/students' },
    { label: 'Faculty',      icon: GraduationCap,     to: '/admin/faculty' },
    { label: 'Timetable',    icon: CalendarDays,      to: '/admin/timetable' },
    { label: 'OD Requests',  icon: ClipboardList,     to: '/admin/od-requests' },
    { label: 'Live Monitor', icon: Radio,             to: '/admin/live-monitor' },
    { label: 'Analytics',    icon: BarChart3,          to: '/admin/analytics' },
  ],
  faculty: [
    { label: 'Dashboard',    icon: LayoutDashboard,   to: '/faculty' },
    { label: 'My Timetable', icon: CalendarDays,      to: '/faculty/timetable' },
    { label: 'Sessions',     icon: BookOpen,           to: '/faculty/sessions' },
    { label: 'Attendance',   icon: CheckSquare,        to: '/faculty/attendance' },
    { label: 'Analytics',    icon: BarChart3,          to: '/faculty/analytics' },
    { label: 'OD Requests',  icon: FileText,           to: '/faculty/od-requests' },
  ],
  student: [
    { label: 'Dashboard',    icon: LayoutDashboard,   to: '/student' },
    { label: 'Timetable',    icon: CalendarDays,      to: '/student/timetable' },
    { label: 'Attendance',   icon: CheckSquare,        to: '/student/attendance' },
    { label: 'OD Request',   icon: FileText,           to: '/student/od' },
    { label: 'Notifications',icon: Bell,               to: '/student/notifications' },
  ],
}

const roleColors = {
  admin:   '#a78bfa',
  faculty: '#34d399',
  student: '#60a5fa',
}

const roleLabels = {
  admin:   'HOD / Admin',
  faculty: 'Faculty',
  student: 'Student',
}

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const links = navConfig[user?.role] || []
  const color = roleColors[user?.role]

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-icon" style={{ background: `linear-gradient(135deg, ${color}, ${color}88)` }}>
            <span>A</span>
          </div>
          <div>
            <div className="logo-name">Attenyu</div>
            <div className="logo-tagline">TriProof Attendance</div>
          </div>
          <button className="sidebar-close-btn" onClick={onClose}><X size={18} /></button>
        </div>

        {/* User card */}
        <div className="sidebar-user">
          <div className="sidebar-avatar" style={{ background: `linear-gradient(135deg, ${color}44, ${color}22)`, border: `1px solid ${color}44` }}>
            <span style={{ color }}>{user?.name?.charAt(0)?.toUpperCase()}</span>
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role" style={{ color }}>
              {roleLabels[user?.role]}
              {user?.section && ` • ${user.section}`}
            </div>
          </div>
        </div>

        <div className="sidebar-divider" />

        {/* Navigation */}
        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Navigation</div>
          {links.map(({ label, icon: Icon, to }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin' || to === '/faculty' || to === '/student'}
              className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
              onClick={onClose}
            >
              <Icon size={18} />
              <span>{label}</span>
              <ChevronRight size={14} className="sidebar-arrow" />
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="sidebar-footer">
          <button className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
          <div className="sidebar-version">v1.0.0 • Attenyu</div>
        </div>
      </aside>
    </>
  )
}
