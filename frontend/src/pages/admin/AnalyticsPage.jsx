import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import api from '../../api/axios'
import toast from 'react-hot-toast'

const COLORS = ['#22c55e','#ef4444','#3b82f6']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:8,padding:'0.75rem 1rem'}}>
      <p style={{fontWeight:600,marginBottom:'0.25rem'}}>{label}</p>
      {payload.map((p,i)=><p key={i} style={{color:p.fill,fontSize:'0.85rem'}}>{p.name}: {p.value}</p>)}
    </div>
  )
}

export default function AnalyticsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(()=>{
    api.get('/admin/analytics').then(r=>setData(r.data)).catch(()=>toast.error('Failed')).finally(()=>setLoading(false))
  },[])

  if(loading) return <div className="loading-center"><div className="spinner"/><p>Loading analytics...</p></div>
  if(!data) return null

  const { overview, attendance, low_attendance_students, od_stats } = data
  const total = parseInt(attendance?.total_count)||0
  const present = parseInt(attendance?.present_count)||0
  const absent = parseInt(attendance?.absent_count)||0
  const od = parseInt(attendance?.od_count)||0

  const pieData = [
    { name: 'Present', value: present },
    { name: 'Absent', value: absent },
    { name: 'OD', value: od },
  ]

  const barData = low_attendance_students?.map(s=>({
    name: s.reg_no,
    attendance: parseFloat(s.attendance_pct)||0,
  }))||[]

  const odByStatus = {}
  od_stats?.forEach(s=>{ odByStatus[s.status]=parseInt(s.count) })
  const odBarData = [
    { name:'Pending', value: odByStatus.pending||0, fill:'#f59e0b' },
    { name:'Approved', value: odByStatus.approved||0, fill:'#22c55e' },
    { name:'Rejected', value: odByStatus.rejected||0, fill:'#ef4444' },
  ]

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Analytics</div>
          <div className="page-subtitle">Institution-wide attendance insights</div>
        </div>
      </div>

      {/* Top stats */}
      <div className="grid-4" style={{marginBottom:'2rem'}}>
        {[
          {label:'Total Records',value:total,color:'#a78bfa'},
          {label:'Present',value:present,color:'#22c55e'},
          {label:'Absent',value:absent,color:'#ef4444'},
          {label:'On Duty',value:od,color:'#60a5fa'},
        ].map(({label,value,color})=>(
          <div key={label} className="stat-card">
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{color}}>{value}</div>
            <div className="stat-sub">{total>0 ? `${Math.round(value/total*100)}% of total`:'No data yet'}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{marginBottom:'2rem'}}>
        {/* Pie chart */}
        <div className="card">
          <div style={{fontWeight:700,marginBottom:'1.25rem',fontFamily:'Space Grotesk'}}>Attendance Distribution</div>
          {total===0 ? <div className="empty-state"><p>No attendance data yet</p></div> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={70} outerRadius={110} paddingAngle={4} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip content={<CustomTooltip/>}/>
                <Legend formatter={(v)=><span style={{color:'var(--text-secondary)',fontSize:'0.85rem'}}>{v}</span>}/>
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* OD bar chart */}
        <div className="card">
          <div style={{fontWeight:700,marginBottom:'1.25rem',fontFamily:'Space Grotesk'}}>OD Requests by Status</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={odBarData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false}/>
              <XAxis dataKey="name" tick={{fill:'var(--text-secondary)',fontSize:13}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:'var(--text-secondary)',fontSize:12}} axisLine={false} tickLine={false}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Bar dataKey="value" radius={[6,6,0,0]}>
                {odBarData.map((e,i)=><Cell key={i} fill={e.fill}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Low attendance chart */}
      {barData.length>0 && (
        <div className="card">
          <div style={{fontWeight:700,marginBottom:'1.25rem',fontFamily:'Space Grotesk'}}>⚠️ Low Attendance Students</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={barData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false}/>
              <XAxis dataKey="name" tick={{fill:'var(--text-secondary)',fontSize:12}} axisLine={false} tickLine={false}/>
              <YAxis domain={[0,100]} tick={{fill:'var(--text-secondary)',fontSize:12}} axisLine={false} tickLine={false} unit="%"/>
              <Tooltip content={<CustomTooltip/>} formatter={(v)=>[`${v}%`,'Attendance']}/>
              <Bar dataKey="attendance" name="Attendance" radius={[6,6,0,0]} fill="var(--accent)"/>
            </BarChart>
          </ResponsiveContainer>
          <div style={{marginTop:'1rem',padding:'0.75rem',background:'var(--red-glow)',border:'1px solid rgba(239,68,68,0.2)',borderRadius:'var(--radius-sm)',fontSize:'0.85rem',color:'var(--red)'}}>
            ⚠️ {low_attendance_students?.length} student(s) have attendance below threshold
          </div>
        </div>
      )}
    </div>
  )
}
