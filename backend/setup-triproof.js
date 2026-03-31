/**
 * setup-triproof.js
 * Creates the two new TriProof tables (biometric_logs + triproof_records).
 * Run ONCE: node setup-triproof.js
 */
require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'attenyu',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function setup() {
  const client = await pool.connect();
  try {
    console.log('📄 Reading triproof_schema.sql...');
    const sql = fs.readFileSync(path.join(__dirname, 'triproof_schema.sql'), 'utf8');
    console.log('🏗️  Creating TriProof tables...\n');
    await client.query(sql);
    console.log('✅ biometric_logs table — OK');
    console.log('✅ triproof_records table — OK');
    console.log('\n🎉 TriProof tables ready! Restart your backend server.\n');
  } catch (err) {
    console.error('❌ Setup failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

setup();
