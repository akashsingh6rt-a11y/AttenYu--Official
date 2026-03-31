/**
 * setup.js — Reads schema.sql and applies it to the database
 * Run ONCE before seed.js: node setup.js
 */
require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'attenyu',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function setup() {
  const client = await pool.connect();
  try {
    console.log('📄 Reading schema.sql...');
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    console.log('🏗️  Applying schema to database...\n');
    await client.query(sql);
    console.log('✅ All tables created successfully!\n');
    console.log('👉 Now run: node seed.js');
  } catch (err) {
    console.error('❌ Setup failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

setup();
