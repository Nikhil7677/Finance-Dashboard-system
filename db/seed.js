/**
 * Database Seed Script
 * 
 * Creates the database schema and inserts demo users and financial records.
 * 
 * Usage:
 *   node db/seed.js
 * 
 * Seeded Accounts:
 *   - admin@example.com   / admin123   (ADMIN)
 *   - analyst@example.com / analyst123 (ANALYST)
 *   - viewer@example.com  / viewer123  (VIEWER)
 */

import pg from 'pg';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'finance_rbac',
});

async function seed() {
  const client = await pool.connect();

  try {
    console.log('🌱 Starting database seed...\n');

    // 1. Run schema SQL
    console.log('📐 Creating tables...');
    const schemaSQL = readFileSync(join(__dirname, 'schema.sql'), 'utf-8');
    await client.query(schemaSQL);
    console.log('   ✅ Schema created successfully.\n');

    // 2. Clean existing data (for re-runs)
    console.log('🧹 Cleaning existing data...');
    await client.query('DELETE FROM records');
    await client.query('DELETE FROM users');
    console.log('   ✅ Cleaned.\n');

    // 3. Hash passwords
    const SALT_ROUNDS = 10;
    const adminHash = await bcrypt.hash('admin123', SALT_ROUNDS);
    const analystHash = await bcrypt.hash('analyst123', SALT_ROUNDS);
    const viewerHash = await bcrypt.hash('viewer123', SALT_ROUNDS);

    // 4. Insert users
    console.log('👤 Seeding users...');
    const usersResult = await client.query(`
      INSERT INTO users (name, email, password_hash, role, status)
      VALUES
        ('Admin User',   'admin@example.com',   $1, 'ADMIN',   'ACTIVE'),
        ('Analyst User', 'analyst@example.com', $2, 'ANALYST', 'ACTIVE'),
        ('Viewer User',  'viewer@example.com',  $3, 'VIEWER',  'ACTIVE')
      RETURNING id, name, email, role
    `, [adminHash, analystHash, viewerHash]);

    const users = usersResult.rows;
    users.forEach(u => console.log(`   ✅ ${u.role}: ${u.email}`));
    console.log('');

    const adminId = users.find(u => u.role === 'ADMIN').id;

    // 5. Insert sample financial records
    console.log('💰 Seeding financial records...');
    const records = [
      // Income records
      { amount: 85000.00, type: 'INCOME',  category: 'Salary',         date: '2025-01-15', notes: 'Monthly salary - January' },
      { amount: 85000.00, type: 'INCOME',  category: 'Salary',         date: '2025-02-15', notes: 'Monthly salary - February' },
      { amount: 85000.00, type: 'INCOME',  category: 'Salary',         date: '2025-03-15', notes: 'Monthly salary - March' },
      { amount: 12000.00, type: 'INCOME',  category: 'Freelance',      date: '2025-01-22', notes: 'Web development project' },
      { amount: 5000.00,  type: 'INCOME',  category: 'Investment',     date: '2025-02-01', notes: 'Dividend income from stocks' },
      { amount: 3500.00,  type: 'INCOME',  category: 'Freelance',      date: '2025-03-10', notes: 'API consulting work' },

      // Expense records
      { amount: 25000.00, type: 'EXPENSE', category: 'Rent',           date: '2025-01-01', notes: 'Monthly rent payment' },
      { amount: 25000.00, type: 'EXPENSE', category: 'Rent',           date: '2025-02-01', notes: 'Monthly rent payment' },
      { amount: 25000.00, type: 'EXPENSE', category: 'Rent',           date: '2025-03-01', notes: 'Monthly rent payment' },
      { amount: 8500.00,  type: 'EXPENSE', category: 'Groceries',      date: '2025-01-10', notes: 'Weekly groceries and supplies' },
      { amount: 7200.00,  type: 'EXPENSE', category: 'Groceries',      date: '2025-02-08', notes: 'Weekly groceries' },
      { amount: 4500.00,  type: 'EXPENSE', category: 'Utilities',      date: '2025-01-20', notes: 'Electricity and water bill' },
      { amount: 3800.00,  type: 'EXPENSE', category: 'Utilities',      date: '2025-02-20', notes: 'Electricity and internet bill' },
      { amount: 15000.00, type: 'EXPENSE', category: 'Healthcare',     date: '2025-02-14', notes: 'Annual health checkup' },
      { amount: 6000.00,  type: 'EXPENSE', category: 'Transportation', date: '2025-03-05', notes: 'Monthly fuel and maintenance' },
    ];

    for (const record of records) {
      await client.query(
        `INSERT INTO records (amount, type, category, date, notes, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [record.amount, record.type, record.category, record.date, record.notes, adminId]
      );
    }
    console.log(`   ✅ ${records.length} financial records created.\n`);

    // 6. Summary
    console.log('═══════════════════════════════════════════');
    console.log('  🎉 Database seeded successfully!');
    console.log('═══════════════════════════════════════════');
    console.log('');
    console.log('  Test Accounts:');
    console.log('  ┌────────────────────────┬────────────┬─────────┐');
    console.log('  │ Email                  │ Password   │ Role    │');
    console.log('  ├────────────────────────┼────────────┼─────────┤');
    console.log('  │ admin@example.com      │ admin123   │ ADMIN   │');
    console.log('  │ analyst@example.com    │ analyst123 │ ANALYST │');
    console.log('  │ viewer@example.com     │ viewer123  │ VIEWER  │');
    console.log('  └────────────────────────┴────────────┴─────────┘');
    console.log('');

  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
