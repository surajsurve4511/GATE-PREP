const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function createDatabase() {
  console.log("Attempting to connect to PostgreSQL to create database...");
  console.log(`User: ${process.env.DB_USER}`);
  console.log(`Host: ${process.env.DB_HOST}`);
  
  try {
    const client = new Client({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      port: Number(process.env.DB_PORT || 5432),
      database: 'postgres',
    });
    await client.connect();

    const dbName = process.env.DB_NAME || 'gate';
    const safeDbName = dbName.replace(/[^a-zA-Z0-9_]/g, '');
    const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [safeDbName]);
    if (exists.rowCount === 0) {
      await client.query(`CREATE DATABASE ${safeDbName}`);
    }
    console.log(`✅ Database '${dbName}' created successfully.`);
    
    console.log("✅ Database setup complete. Tables will be created when you start the server.");
    await client.end();
  } catch (error) {
    console.error('❌ Error creating database:', error.message);
    console.error('Please check your credentials and ensure PostgreSQL server is running.');
    process.exit(1);
  }
}

createDatabase();