import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

export const SocketProvider = ({ children }) => {
  const { user } = useAuth()
  const socketRef = useRef(null)
  const [socket, setSocket] = useState(null)

  useEffect(() => {
    if (!user) return

    const s = io('http://localhost:5000', {
      transports: ['websocket'],
      reconnection: true,
    })

    s.on('connect', () => {
      console.log('Socket connected:', s.id)
      // Auto-join the appropriate room
      if (user.role === 'student') {
        s.emit('join:student', {
          section: user.section,
          department: user.department,
          student_id: user.student_id,
          name: user.name,
        })
      }
    })

    socketRef.current = s
    setSocket(s)

    return () => {
      s.disconnect()
    }
  }, [user])

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  )
}

export const useSocket = () => useContext(SocketContext)
