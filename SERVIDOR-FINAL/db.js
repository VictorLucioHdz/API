const mysql = require('mysql2/promise');

const dbUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
const dbConfig = dbUrl
  ? { uri: dbUrl, allowPublicKeyRetrieval: true }
  : {
      host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
      user: process.env.MYSQLUSER || process.env.DB_USER || 'root',
      password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || 'admin1234',
      database: process.env.MYSQLDATABASE || process.env.DB_NAME || 'tareas',
      port: Number(process.env.MYSQLPORT || process.env.DB_PORT || 3306),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      allowPublicKeyRetrieval: true
    };

const pool = mysql.createPool(dbConfig);

async function inicializarBD() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tareas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      titulo VARCHAR(100) NOT NULL,
      descripcion VARCHAR(500) DEFAULT '',
      completado BOOLEAN NOT NULL DEFAULT FALSE,
      creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('Base de datos MySQL conectada y tabla "tareas" lista.');
}

module.exports = { pool, inicializarBD };
