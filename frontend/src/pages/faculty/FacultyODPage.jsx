import { useEffect, useState } from 'react'
import { FileText, Eye } from 'lucide-react'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export default function FacultyODPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/faculty/od-requests').then(r=>setRequests(r.data.requests)).catch(()=>toast.error('Failed')).finally(()=>setLoading(false))
  },[])

  return (
    <div className="animate-fade">
      <div className="page-header">
        <div>
          <div className="page-title">Approved OD Requests</div>
          <div className="page-subtitle">Students with approved On-Duty requests</div>
        </div>
      </div>
      {loading ? <div className="loading-center"><div className="spinner"/></div> : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>STUDENT</th><th>REG NO</th><th>SECTION</th><th>REASON</th><th>DATES</th><th>DOCUMENT</th></tr></thead>
            <tbody>
              {requests.length===0 ? <tr><td colSpan={6} style={{textAlign:'center',color:'var(--text-muted)',padding:'3rem'}}>No approved OD requests</td></tr>
              : requests.map(r=>(
                <tr key={r.id}>
                  <td style={{fontWeight:600}}>{r.student_name}</td>
                  <td><code style={{fontSize:'0.82rem',background:'var(--bg-hover)',padding:'0.2rem 0.5rem',borderRadius:4}}>{r.reg_no}</code></td>
                  <td><span className="badge badge-od">{r.section}</span></td>
                  <td style={{color:'var(--text-secondary)',fontSize:'0.87rem',maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.reason}</td>
                  <td style={{fontSize:'0.82rem',color:'var(--text-secondary)'}}>{r.start_date?.split('T')[0]} → {r.end_date?.split('T')[0]}</td>
                  <td>{r.file_url ? <a href={r.file_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm"><Eye size={14}/> View</a> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
