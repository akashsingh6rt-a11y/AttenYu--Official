import { Routes, Route } from 'react-router-dom'
import { useState } from 'react'
import Sidebar from '../../components/Sidebar'
import Topbar from '../../components/Topbar'
import FacultyDashboard from './FacultyDashboard'
import FacultyTimetable from './FacultyTimetable'
import SessionsPage from './SessionsPage'
import AttendancePage from './AttendancePage'
import FacultyODPage from './FacultyODPage'
import TriProofSheet from './TriProofSheet'
import FacultyAnalytics from './FacultyAnalytics'

export default function FacultyLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <div className="layout">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="main-content">
        <Topbar onMenuClick={() => setMobileOpen(true)} pageTitle="Faculty Panel" />
        <div className="page-content">
          <Routes>
            <Route index element={<FacultyDashboard />} />
            <Route path="timetable"     element={<FacultyTimetable />} />
            <Route path="sessions"      element={<SessionsPage />} />
            <Route path="attendance"    element={<AttendancePage />} />
            <Route path="od-requests"   element={<FacultyODPage />} />
            <Route path="triproof/:id"  element={<TriProofSheet />} />
            <Route path="analytics"     element={<FacultyAnalytics />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
