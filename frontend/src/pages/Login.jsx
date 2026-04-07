import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { Eye, EyeOff, Shield, Loader2, Sun, Moon } from 'lucide-react'
import toast from 'react-hot-toast'
import './Login.css'

const SAMPLE_CREDENTIALS = [
  { role: 'Admin',   email: 'admin@attenyu.edu',                 password: 'Admin@123',   color: '#a78bfa' },
  { role: 'Faculty', email: 'padmapriyas@attenyu.edu',           password: 'Faculty@123', color: '#34d399' },
  { role: 'Student', email: 'akash.ra2411030020198@attenyu.edu', password: 'Student@123', color: '#60a5fa' },
]


export default function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const { login, loading }      = useAuth()
  const { theme, toggleTheme }  = useTheme()
  const navigate                = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) return toast.error('Please fill in all fields')
    const result = await login(email, password)
    if (result.success) {
      toast.success('Welcome back! 🎉')
      navigate(`/${result.role}`)
    } else {
      toast.error(result.error)
    }
  }

  const fillCredentials = (cred) => {
    setEmail(cred.email)
    setPassword(cred.password)
    toast(`${cred.role} credentials filled`, { icon: '✨' })
  }

  return (
    <div className="login-layout">
      {/* Theme toggle in top-right corner of login */}
      <button
        className="login-theme-toggle"
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      {/* Left: Form */}
      <div className="login-form-side">
        <div className="login-form-container animate-fade">

          {/* Logo */}
          <div className="login-logo">
            <div className="login-logo-icon">
              <Shield size={22} />
            </div>
            <div>
              <div className="login-logo-name">Attenyu</div>
              <div className="login-logo-sub">TriProof Attendance System</div>
            </div>
          </div>

          <div className="login-heading">
            <h1>Welcome back</h1>
            <p>Sign in to your account to continue</p>
          </div>

          {/* Quick fill credentials */}
          <div className="login-quick-fill">
            <div className="login-quick-label">Quick sign-in</div>
            <div className="login-quick-btns">
              {SAMPLE_CREDENTIALS.map((c) => (
                <button
                  key={c.role}
                  type="button"
                  className="quick-btn"
                  style={{ '--qc': c.color }}
                  onClick={() => fillCredentials(c)}
                >
                  {c.role}
                </button>
              ))}
            </div>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="you@attenyu.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <div className="pw-wrap">
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg login-submit" disabled={loading}>
              {loading ? <><Loader2 size={18} className="spin-icon" /> Signing in...</> : 'Sign In'}
            </button>
          </form>

          <div className="login-footer-note">
            <Shield size={13} />
            Protected by JWT authentication &amp; bcrypt encryption
          </div>
        </div>
      </div>

      {/* Right: Art panel */}
      <div className="login-art-side">
        <div className="login-art-content">
          <div className="art-shapes">
            <div className="art-shape s1" />
            <div className="art-shape s2" />
            <div className="art-shape s3" />
            <div className="art-shape s4" />
            <div className="art-shape s5" />
            <div className="art-glow g1" />
            <div className="art-glow g2" />
          </div>
          <div className="art-text">
            <div className="art-headline">Smart Attendance</div>
            <div className="art-sub">Real-time • Secure • Transparent</div>
            <div className="art-features">
              {['🔴 Real-time WebSocket sessions','✅ Prevent proxy attendance','📊 Analytics & insights','📄 OD request management'].map(f => (
                <div key={f} className="art-feature-tag">{f}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
