import { useEffect, useState } from 'react'
import {
  PieChart, Pie, Cell, Tooltip as PieTooltip, Legend as PieLegend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as BarTooltip, Legend as BarLegend,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts'
import { TrendingUp, Users, BarChart2, RefreshCw, Award, AlertTriangle, Star } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

// ── Color palette ─────────────────────────────────────────────────
const COLORS = {
  above90: '#22c55e',
  above80: '#60a5fa',
  above75: '#f59e0b',
  below75: '#ef4444',
}

const PIE_DATA_KEYS = [
  { key: 'above90', label: '≥ 90% (Excellent)', color: COLORS.above90 },
  { key: 'above80', label: '80-89% (Good)',     color: COLORS.above80 },
  { key: 'above75', label: '75-79% (Average)',  color: COLORS.above75 },
  { key: 'below75', label: '< 75% (At Risk)',   color: COLORS.below75 },
]

function getBandColor(pct) {
  if (pct >= 90) return COLORS.above90
  if (pct >= 80) return COLORS.above80
  if (pct >= 75) return COLORS.above75
  return COLORS.below75
}

function getBandLabel(pct) {
  if (pct >= 90) return { label: 'Excellent', icon: '⭐' }
  if (pct >= 80) return { label: 'Good',      icon: '✅' }
  if (pct >= 75) return { label: 'Average',   icon: '⚠️' }
  return          { label: 'At Risk',   icon: '🚨' }
}

// Custom tooltip for PieChart
const CustomPieTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const d = payload[0]
  return (
    <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8,
                  padding:'0.6rem 1rem', fontSize:'0.85rem' }}>
      <strong style={{ color: d.payload.fill }}>{d.name}</strong>
      <div>{d.value} student{d.value !== 1 ? 's' : ''}</div>
    </div>
  )
}

// Custom tooltip for BarChart
const CustomBarTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8,
                  padding:'0.75rem 1rem', fontSize:'0.83rem', maxWidth:220 }}>
      <div style={{ fontWeight:700, marginBottom:'0.4rem', wordBreak:'break-word' }}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {p.value}{p.dataKey === 'avg_attendance' ? '%' : ''}
        </div>
      ))}
    </div>
  )
}

export default function FacultyAnalytics() {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get('/faculty/attendance-analytics')
      .then(r => setData(r.data))
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  if (loading) return <div className="loading-center"><div className="spinner"/></div>
  if (!data)   return <div className="card"><div className="empty-state"><p>No analytics data yet.</p></div></div>

  const { students, summary, subject_stats } = data

  // ── Pie chart data ─────────────────────────────────────────────
  const pieData = PIE_DATA_KEYS.map(d => ({
    name:  d.label,
    value: summary[d.key] || 0,
    fill:  d.color,
  })).filter(d => d.value > 0)

  // ── Bar chart data (subject-wise avg) ─────────────────────────
  const barData = (subject_stats || []).map(s => ({
    name:           s.subject.split('(')[0].trim().slice(0, 28),
    avg_attendance: s.avg_attendance,
    present:        parseInt(s.present_count) || 0,
  }))

  // ── Radar chart data (per-student) ───────────────────────────
  const radarData = students.map(s => ({
    name:       s.name.split(' ')[0],
    attendance: s.percentage,
    target:     75,
    excellent:  90,
  }))

  const totalStudents = students.length
  const atRisk        = summary.below75 || 0
  const excellent     = summary.above90 || 0
  const avgPct        = totalStudents
    ? Math.round(students.reduce((sum, s) => sum + s.percentage, 0) / totalStudents)
    : 0

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Attendance Analytics</div>
          <div className="page-subtitle">Section {data.section} • {data.department}</div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={load}><RefreshCw size={15}/> Refresh</button>
      </div>

      {/* ── Summary stat cards ── */}
      <div className="grid-4" style={{ marginBottom:'2rem' }}>
        <div className="stat-card">
          <div className="stat-label" style={{ display:'flex', alignItems:'center', gap:'0.4rem' }}>
            <Users size={14}/> Total Students
          </div>
          <div className="stat-value" style={{ color:'var(--accent)' }}>{totalStudents}</div>
          <div className="stat-sub">in section {data.section}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label" style={{ display:'flex', alignItems:'center', gap:'0.4rem' }}>
            <Star size={14}/> Excellent (≥90%)
          </div>
          <div className="stat-value" style={{ color: COLORS.above90 }}>{excellent}</div>
          <div className="stat-sub">above 90% attendance</div>
        </div>
        <div className="stat-card">
          <div className="stat-label" style={{ display:'flex', alignItems:'center', gap:'0.4rem' }}>
            <TrendingUp size={14}/> Class Average
          </div>
          <div className="stat-value" style={{ color: getBandColor(avgPct) }}>{avgPct}%</div>
          <div className="stat-sub">overall attendance</div>
        </div>
        <div className="stat-card">
          <div className="stat-label" style={{ display:'flex', alignItems:'center', gap:'0.4rem' }}>
            <AlertTriangle size={14}/> At Risk (&lt;75%)
          </div>
          <div className="stat-value" style={{ color: COLORS.below75 }}>{atRisk}</div>
          <div className="stat-sub">need immediate attention</div>
        </div>
      </div>

      {/* ── Row 1: Pie + Bar ── */}
      <div className="grid-2" style={{ marginBottom:'2rem' }}>
        {/* ── Pie Chart ── */}
        <div className="card">
          <div style={{ fontWeight:700, marginBottom:'1.25rem', fontFamily:'Space Grotesk',
                        display:'flex', alignItems:'center', gap:'0.5rem' }}>
            <BarChart2 size={18} color="#a78bfa"/> Attendance Band Distribution
          </div>
          {pieData.length === 0 ? (
            <div className="empty-state" style={{ padding:'3rem 1rem' }}>
              <p>No session data yet</p>
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%" cy="50%"
                    innerRadius={65} outerRadius={105}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill}/>
                    ))}
                  </Pie>
                  <PieTooltip content={<CustomPieTooltip/>}/>
                  <PieLegend
                    formatter={(value) => (
                      <span style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Legend pills */}
              <div style={{ display:'flex', flexWrap:'wrap', gap:'0.5rem', marginTop:'0.75rem' }}>
                {PIE_DATA_KEYS.map(d => (
                  <div key={d.key} style={{
                    display:'flex', alignItems:'center', gap:'0.4rem',
                    background: `${d.color}18`, border:`1px solid ${d.color}44`,
                    borderRadius:20, padding:'0.25rem 0.75rem', fontSize:'0.78rem',
                  }}>
                    <div style={{ width:8, height:8, borderRadius:'50%', background:d.color }}/>
                    <span style={{ color:'var(--text-secondary)' }}>{d.label}</span>
                    <strong style={{ color:d.color }}>{summary[d.key] || 0}</strong>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* ── Bar Chart (subject-wise) ── */}
        <div className="card">
          <div style={{ fontWeight:700, marginBottom:'1.25rem', fontFamily:'Space Grotesk',
                        display:'flex', alignItems:'center', gap:'0.5rem' }}>
            <BarChart2 size={18} color="#34d399"/> Subject-wise Avg Attendance (%)
          </div>
          {barData.length === 0 ? (
            <div className="empty-state" style={{ padding:'3rem 1rem' }}><p>No closed sessions yet</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData} margin={{ top:10, right:10, left:-10, bottom:60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false}/>
                <XAxis
                  dataKey="name" tick={{ fontSize:11, fill:'var(--text-secondary)' }}
                  angle={-35} textAnchor="end" interval={0}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize:11, fill:'var(--text-secondary)' }}
                  tickFormatter={v => `${v}%`}/>
                {/* 75% threshold reference */}
                <BarTooltip content={<CustomBarTooltip/>}/>
                <BarLegend wrapperStyle={{ fontSize:'0.8rem', paddingTop:'0.5rem' }}/>
                <Bar dataKey="avg_attendance" name="Avg Attendance %" radius={[6,6,0,0]}>
                  {barData.map((entry, i) => (
                    <Cell key={i} fill={getBandColor(entry.avg_attendance)}/>
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* ── Radar Chart (individual students) ── */}
      <div className="card" style={{ marginBottom:'2rem' }}>
        <div style={{ fontWeight:700, marginBottom:'1.25rem', fontFamily:'Space Grotesk',
                      display:'flex', alignItems:'center', gap:'0.5rem' }}>
          <Award size={18} color="#f59e0b"/> Individual Student Attendance Radar
        </div>
        {radarData.length === 0 ? (
          <div className="empty-state"><p>No student data</p></div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <RadarChart data={radarData} margin={{ top:10, right:30, bottom:10, left:30 }}>
              <PolarGrid stroke="var(--border)"/>
              <PolarAngleAxis dataKey="name"
                tick={{ fontSize:13, fill:'var(--text-secondary)', fontWeight:600 }}/>
              <PolarRadiusAxis domain={[0, 100]} tickCount={5}
                tick={{ fontSize:10, fill:'var(--text-muted)' }}
                tickFormatter={v => `${v}%`}/>
              <Radar name="Attendance %" dataKey="attendance"
                stroke="#6c63ff" fill="#6c63ff" fillOpacity={0.25}
                dot={{ r:5, fill:'#6c63ff', strokeWidth:2, stroke:'#fff' }}/>
              <Radar name="Min Required (75%)" dataKey="target"
                stroke="#ef4444" fill="#ef4444" fillOpacity={0.06}
                strokeDasharray="5 5"/>
              <Radar name="Excellent (90%)" dataKey="excellent"
                stroke="#22c55e" fill="#22c55e" fillOpacity={0.04}
                strokeDasharray="3 3"/>
              <PieTooltip
                formatter={(v, name) => [`${v}%`, name]}
                contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:'0.83rem' }}
              />
              <BarLegend wrapperStyle={{ fontSize:'0.8rem' }}/>
            </RadarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Per-student attendance table ── */}
      <div className="card">
        <div style={{ fontWeight:700, marginBottom:'1.25rem', fontFamily:'Space Grotesk' }}>
          Student-wise Breakdown
        </div>
        {students.length === 0 ? (
          <div className="empty-state"><p>No student data yet</p></div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
            {students.map(s => {
              const { label, icon } = getBandLabel(s.percentage)
              const color = getBandColor(s.percentage)
              return (
                <div key={s.student_id}
                  style={{ display:'flex', alignItems:'center', gap:'1rem',
                           padding:'0.9rem 1rem', borderRadius:'var(--radius-sm)',
                           background:`${color}0a`, border:`1px solid ${color}25` }}>
                  <div style={{ fontSize:'1.3rem', flexShrink:0 }}>{icon}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600 }}>{s.name}</div>
                    <div style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>
                      {s.reg_no} • {s.attended}/{s.total_sessions} classes attended
                    </div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:'1.3rem', fontWeight:800, color, fontFamily:'Space Grotesk' }}>
                      {s.percentage}%
                    </div>
                    <div style={{ fontSize:'0.75rem', color, fontWeight:600 }}>{label}</div>
                  </div>
                  {/* progress bar */}
                  <div style={{ width:110 }}>
                    <div className="progress-bar-wrap">
                      <div className="progress-bar-fill"
                        style={{ width:`${s.percentage}%`, background:color }}/>
                    </div>
                    {/* threshold lines */}
                    <div style={{ display:'flex', justifyContent:'space-between',
                                  fontSize:'0.65rem', color:'var(--text-muted)', marginTop:'0.2rem' }}>
                      <span>0</span><span style={{ color:'#ef444488' }}>75</span>
                      <span style={{ color:'#60a5fa88' }}>90</span><span>100</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
