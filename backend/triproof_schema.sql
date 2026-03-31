-- ============================================================
-- TriProof Attendance System — Additional Tables
-- Run with: node setup-triproof.js
-- ============================================================

-- Daily biometric log (one record per student per day, auto-created on login)
CREATE TABLE IF NOT EXISTS biometric_logs (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       DATE NOT NULL DEFAULT CURRENT_DATE,
  logged_at  TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Per-student, per-session TriProof record tracking all 3 checks
CREATE TABLE IF NOT EXISTS triproof_records (
  id          SERIAL PRIMARY KEY,
  session_id  INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  student_id  INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,

  -- Check 1: Biometric (auto on student login)
  biometric_ok  BOOLEAN DEFAULT FALSE,
  biometric_at  TIMESTAMP,

  -- Check 2: Manual presence button (student clicks during attendance window)
  manual_ok     BOOLEAN DEFAULT FALSE,
  manual_at     TIMESTAMP,

  -- Check 3: BLE (3 sub-checks fired by server timer; 2/3 required)
  ble1_ok  BOOLEAN DEFAULT FALSE,
  ble1_at  TIMESTAMP,
  ble2_ok  BOOLEAN DEFAULT FALSE,
  ble2_at  TIMESTAMP,
  ble3_ok  BOOLEAN DEFAULT FALSE,
  ble3_at  TIMESTAMP,

  -- Final computed status (present only if ALL 3 checks pass)
  final_status  VARCHAR(20) DEFAULT 'pending'
                CHECK (final_status IN ('pending','present','absent')),

  -- Admin revocation
  revoked        BOOLEAN DEFAULT FALSE,
  revoked_by     INTEGER REFERENCES users(id),
  revoke_reason  TEXT,
  revoked_at     TIMESTAMP,

  created_at  TIMESTAMP DEFAULT NOW(),
  updated_at  TIMESTAMP DEFAULT NOW(),

  UNIQUE(session_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_triproof_session  ON triproof_records(session_id);
CREATE INDEX IF NOT EXISTS idx_triproof_student  ON triproof_records(student_id);
CREATE INDEX IF NOT EXISTS idx_biometric_user    ON biometric_logs(user_id, date);
