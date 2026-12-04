// Conexión a MySQL mediante un pool de conexiones.
// Los datos se leen del fichero .env (ver .env.example).
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'autoescuela',
  charset: 'utf8mb4', // tildes y ñ correctas
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true // devuelve DATE/TIMESTAMP como texto ('2026-12-01'), sin líos de zona horaria
});

module.exports = pool;
