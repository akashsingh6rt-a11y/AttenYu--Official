import { Routes, Route } from 'react-router-dom'
import { useState } from 'react'
import Sidebar from '../../components/Sidebar'
import Topbar from '../../components/Topbar'
import AdminDashboard from './AdminDashboard'
import StudentsPage from './StudentsPage'
import FacultyPage from './FacultyPage'
import TimetablePage from './TimetablePage'
import ODRequestsPage from './ODRequestsPage'
import AnalyticsPage from './AnalyticsPage'
import LiveMonitor from './LiveMonitor'

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <div className="layout">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="main-content">
        <Topbar onMenuClick={() => setMobileOpen(true)} pageTitle="Admin Panel" />
        <div className="page-content">
          <Routes>
            <Route index element={<AdminDashboard />} />
            <Route path="students"     element={<StudentsPage />} />
            <Route path="faculty"      element={<FacultyPage />} />
            <Route path="timetable"    element={<TimetablePage />} />
            <Route path="od-requests"  element={<ODRequestsPage />} />
            <Route path="live-monitor" element={<LiveMonitor />} />
            <Route path="analytics"    element={<AnalyticsPage />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
