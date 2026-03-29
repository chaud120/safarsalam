const mysql = require("mysql2");
require('dotenv').config();

// PlanetScale format: mysql://[user]:[password]@[host]/[database]?ssl={"rejectUnauthorized":true}
const connectionString = process.env.DATABASE_URL;

const pool = connectionString
  ? mysql.createPool({
      connectionLimit: 10,
      waitForConnections: true,
      queueLimit: 0,
      uri: connectionString,
      enableKeepAlive: true
    })
  : mysql.createPool({
      host: process.env.MYSQLHOST || process.env.DB_HOST || "localhost",
      user: process.env.MYSQLUSER || process.env.DB_USER || "root",
      password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || "",
      database: process.env.MYSQLDATABASE || process.env.DB_NAME || "covoiturage",
      port: process.env.MYSQLPORT || 3306,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

module.exports = pool;