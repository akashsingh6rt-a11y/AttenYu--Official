import { useEffect, useState } from 'react'
import { Users, GraduationCap, BookOpen, TrendingUp, AlertCircle, CheckCircle2, Clock } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/admin/analytics')
      .then(r => setAnalytics(r.data))
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="loading-center">
      <div className="spinner" />
      <p>Loading dashboard...</p>
    </div>
  )

  const { overview, attendance, low_attendance_students, od_stats } = analytics || {}
  const total = parseInt(attendance?.total_count) || 0
  const present = parseInt(attendance?.present_count) || 0
  const absent = parseInt(attendance?.absent_count) || 0
  const od = parseInt(attendance?.od_count) || 0
  const pct = total > 0 ? Math.round((present + od) / total * 100) : 0

  const odByStatus = {}
  od_stats?.forEach(s => { odByStatus[s.status] = parseInt(s.count) })

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Admin Dashboard</div>
          <div className="page-subtitle">Overview of your institution's attendance system</div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-label">Total Students</div>
          <div className="stat-value" style={{ color: '#60a5fa' }}>{overview?.total_students ?? '—'}</div>
          <div className="stat-sub">Enrolled across all sections</div>
          <Users size={32} style={{ position:'absolute', right:'1rem', bottom:'1rem', opacity:0.05, color:'#60a5fa' }} />
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Faculty</div>
          <div className="stat-value" style={{ color: '#34d399' }}>{overview?.total_faculty ?? '—'}</div>
          <div className="stat-sub">Active instructors</div>
          <GraduationCap size={32} style={{ position:'absolute', right:'1rem', bottom:'1rem', opacity:0.05, color:'#34d399' }} />
        </div>
        <div className="stat-card">
          <div className="stat-label">Sessions Held</div>
          <div className="stat-value" style={{ color: '#a78bfa' }}>{overview?.total_sessions ?? '—'}</div>
          <div className="stat-sub">Completed class sessions</div>
          <BookOpen size={32} style={{ position:'absolute', right:'1rem', bottom:'1rem', opacity:0.05, color:'#a78bfa' }} />
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Attendance</div>
          <div className="stat-value" style={{ color: pct >= 75 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444' }}>{pct}%</div>
          <div className="stat-sub">{present + od} present out of {total} records</div>
          <TrendingUp size={32} style={{ position:'absolute', right:'1rem', bottom:'1rem', opacity:0.05 }} />
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '2rem' }}>
        {/* Attendance breakdown */}
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: '1.25rem', fontFamily: 'Space Grotesk' }}>Attendance Breakdown</div>
          {[
            { label: 'Present', value: present, total, color: '#22c55e' },
            { label: 'Absent', value: absent, total, color: '#ef4444' },
            { label: 'On Duty (OD)', value: od, total, color: '#3b82f6' },
          ].map(({ label, value, total, color }) => (
            <div key={label} style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                <span style={{ fontWeight: 600 }}>{value} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>/ {total}</span></span>
              </div>
              <div className="progress-bar-wrap">
                <div className="progress-bar-fill" style={{ width: total > 0 ? `${value / total * 100}%` : '0%', background: color }} />
              </div>
            </div>
          ))}
        </div>

        {/* OD Stats */}
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: '1.25rem', fontFamily: 'Space Grotesk' }}>OD Request Status</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[
              { label: 'Pending Review', count: odByStatus.pending || 0, icon: Clock, color: '#f59e0b' },
              { label: 'Approved', count: odByStatus.approved || 0, icon: CheckCircle2, color: '#22c55e' },
              { label: 'Rejected', count: odByStatus.rejected || 0, icon: AlertCircle, color: '#ef4444' },
            ].map(({ label, count, icon: Icon, color }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={18} color={color} />
                </div>
                <span style={{ flex: 1, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{label}</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 700, color, fontFamily: 'Space Grotesk' }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Low Attendance */}
      {low_attendance_students?.length > 0 && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, marginBottom: '1.25rem', fontFamily: 'Space Grotesk' }}>
            <AlertCircle size={18} color="#ef4444" />
            Students with Low Attendance
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>NAME</th>
                  <th>REG NO</th>
                  <th>DEPT</th>
                  <th>SECTION</th>
                  <th>ATTENDANCE %</th>
                </tr>
              </thead>
              <tbody>
                {low_attendance_students.map((s, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{s.name}</td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{s.reg_no}</td>
                    <td>{s.department}</td>
                    <td><span className="badge" style={{ background: 'var(--bg-hover)', color: 'var(--text-secondary)' }}>{s.section}</span></td>
                    <td>
                      <span className="badge" style={{
                        background: parseFloat(s.attendance_pct) < 50 ? 'var(--red-glow)' : 'var(--yellow-glow)',
                        color: parseFloat(s.attendance_pct) < 50 ? 'var(--red)' : 'var(--yellow)',
                        border: `1px solid ${parseFloat(s.attendance_pct) < 50 ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}`,
                      }}>
                        {s.attendance_pct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
