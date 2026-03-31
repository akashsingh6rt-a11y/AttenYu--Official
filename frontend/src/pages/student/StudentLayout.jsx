import { Routes, Route } from 'react-router-dom'
import { useState } from 'react'
import Sidebar from '../../components/Sidebar'
import Topbar from '../../components/Topbar'
import StudentDashboard from './StudentDashboard'
import StudentTimetable from './StudentTimetable'
import StudentAttendance from './StudentAttendance'
import StudentOD from './StudentOD'
import StudentNotifications from './StudentNotifications'
import AttendancePopup from './AttendancePopup'

export default function StudentLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <div className="layout">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="main-content">
        <Topbar onMenuClick={() => setMobileOpen(true)} pageTitle="Student Portal" />
        <div className="page-content">
          <Routes>
            <Route index element={<StudentDashboard />} />
            <Route path="timetable" element={<StudentTimetable />} />
            <Route path="attendance" element={<StudentAttendance />} />
            <Route path="od" element={<StudentOD />} />
            <Route path="notifications" element={<StudentNotifications />} />
          </Routes>
        </div>
      </div>
      {/* Global real-time attendance popup */}
      <AttendancePopup />
    </div>
  )
}
