/**
 * bleScheduler.js
 * Schedules the 3 BLE proximity checks for a session using setTimeout.
 * 
 * NORMAL mode: BLE1 @ 0 min, BLE2 @ 23 min, BLE3 @ 46 min
 * FAST mode  : BLE1 @ 0 s,   BLE2 @ 30 s,   BLE3 @ 60 s   (set BLE_FAST_MODE=true in .env)
 */
const pool = require('../config/db');

const FAST_MODE = process.env.BLE_FAST_MODE === 'true';
const BLE2_DELAY_MS = FAST_MODE ?  30 * 1000 : 23 * 60 * 1000;
const BLE3_DELAY_MS = FAST_MODE ?  60 * 1000 : 46 * 60 * 1000;

/**
 * Marks bleN_ok = true for all students in a session and emits a socket event.
 */
async function fireBLE(io, session_id, checkNum) {
  try {
    const col   = `ble${checkNum}_ok`;
    const colAt = `ble${checkNum}_at`;

    await pool.query(
      `UPDATE triproof_records SET ${col}=true, ${colAt}=NOW(), updated_at=NOW() WHERE session_id=$1`,
      [session_id]
    );

    // Fetch section/dept for student room broadcast
    const sRes = await pool.query(
      'SELECT section, department FROM sessions WHERE id=$1',
      [session_id]
    );

    const payload = { session_id, check: checkNum, time: new Date().toISOString() };

    // Notify faculty watching the session
    io.to(`session_${session_id}`).emit('triproof:ble_fired', payload);

    // Notify students in the section
    if (sRes.rows[0]) {
      const { section, department } = sRes.rows[0];
      io.to(`section_${section}_${department}`).emit('triproof:ble_fired', payload);
    }

    console.log(`📡 BLE${checkNum} fired for session ${session_id}`);
  } catch (err) {
    console.error(`❌ BLE${checkNum} fire error (session ${session_id}):`, err.message);
  }
}

/**
 * Recomputes final_status for all pending records in a session.
 * Present = biometric_ok AND manual_ok AND (ble1+ble2+ble3 >= 2)
 */
async function computeFinalStatus(io, session_id) {
  try {
    await pool.query(`
      UPDATE triproof_records
      SET final_status = CASE
        WHEN revoked THEN 'absent'
        WHEN biometric_ok
         AND manual_ok
         AND (ble1_ok::int + ble2_ok::int + ble3_ok::int) >= 2
        THEN 'present'
        ELSE 'absent'
      END,
      updated_at = NOW()
      WHERE session_id = $1
    `, [session_id]);

    if (io) {
      io.to(`session_${session_id}`).emit('triproof:finalized', { session_id });
      const sRes = await pool.query('SELECT section, department FROM sessions WHERE id=$1', [session_id]);
      if (sRes.rows[0]) {
        const { section, department } = sRes.rows[0];
        io.to(`section_${section}_${department}`).emit('triproof:finalized', { session_id });
      }
    }

    console.log(`✅ Final status computed for session ${session_id}`);
  } catch (err) {
    console.error(`❌ Final status error (session ${session_id}):`, err.message);
  }
}

/**
 * Starts the BLE timer chain for a session.
 * Call this once immediately after a session is created.
 */
function scheduleBLE(io, session) {
  const { id: session_id } = session;
  const mode = FAST_MODE ? `FAST (0/30s/60s)` : `NORMAL (0/23min/46min)`;
  console.log(`⏱️  BLE scheduler started for session ${session_id} [${mode}]`);

  // BLE1 — immediately at session start
  fireBLE(io, session_id, 1);

  // BLE2
  setTimeout(() => fireBLE(io, session_id, 2), BLE2_DELAY_MS);

  // BLE3 + compute final status
  setTimeout(async () => {
    await fireBLE(io, session_id, 3);
    await computeFinalStatus(io, session_id);
  }, BLE3_DELAY_MS);
}

module.exports = { scheduleBLE, computeFinalStatus };
