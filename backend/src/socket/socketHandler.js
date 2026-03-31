/**
 * Socket.io handler for real-time attendance
 * Rooms:
 *   section_<section>_<department>  → all students in a section
 *   session_<session_id>            → faculty monitoring a session
 */
const setupSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Student joins their section room
    socket.on('join:student', ({ section, department, student_id, name }) => {
      const room = `section_${section}_${department}`;
      socket.join(room);
      console.log(`👤 Student ${name} joined room: ${room}`);
    });

    // Faculty joins a session room to monitor live attendance
    socket.on('join:faculty', ({ session_id, faculty_name }) => {
      const room = `session_${session_id}`;
      socket.join(room);
      console.log(`🎓 Faculty ${faculty_name} monitoring session: ${session_id}`);
    });

    // Student confirms attendance
    socket.on('attendance:confirm', async ({ session_id, student_id, name }) => {
      // Broadcast update to faculty watching this session
      io.to(`session_${session_id}`).emit('attendance:confirmed', {
        student_id,
        session_id,
        name,
        status: 'present',
        timestamp: new Date().toISOString(),
      });
      console.log(`✅ ${name} confirmed attendance for session ${session_id}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = setupSocket;
