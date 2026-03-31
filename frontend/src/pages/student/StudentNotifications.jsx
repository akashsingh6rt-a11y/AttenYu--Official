import { useEffect, useState } from 'react'
import { Bell, CheckCircle2, AlertCircle, Info } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

const iconMap = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}
const colorMap = {
  success: 'var(--green)',
  error: 'var(--red)',
  info: 'var(--accent)',
}

export default function StudentNotifications() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/student/notifications').then(r => setNotifications(r.data.notifications))
      .catch(() => toast.error('Failed')).finally(() => setLoading(false))
  },[])

  if (loading) return <div className="loading-center"><div className="spinner"/></div>

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Notifications</div>
          <div className="page-subtitle">{notifications.length} notifications</div>
        </div>
      </div>
      {notifications.length === 0 ? (
        <div className="card"><div className="empty-state"><Bell size={40}/><p>No notifications yet</p></div></div>
      ) : (
        <div style={{ display:'flex',flexDirection:'column',gap:'0.75rem' }}>
          {notifications.map(n => {
            const Icon = iconMap[n.type] || Info
            const color = colorMap[n.type] || 'var(--accent)'
            return (
              <div key={n.id} className="card" style={{ display:'flex',alignItems:'flex-start',gap:'1rem', opacity: n.is_read ? 0.7 : 1, borderLeft:`3px solid ${color}` }}>
                <div style={{ width:36,height:36,borderRadius:8,background:`${color}22`,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                  <Icon size={18} color={color}/>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:'0.9rem',color:'var(--text-primary)' }}>{n.message}</div>
                  <div style={{ fontSize:'0.78rem',color:'var(--text-muted)',marginTop:'0.25rem' }}>{new Date(n.created_at).toLocaleString()}</div>
                </div>
                {!n.is_read && <div style={{ width:8,height:8,borderRadius:'50%',background:'var(--accent)',flexShrink:0,marginTop:'0.35rem' }}/>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
