import mysql from "mysql2";

export const db = mysql.createPool({
  host: "localhost",
  user: "warehouse_user",
  password: "Meghana@66",
  database: "warehouse_db",
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

db.getConnection((err, connection) => {
  if (err) {
    console.error("❌ MySQL connection failed:");
console.error(err);
  } else {
    console.log("✅ MySQL connected successfully");
    connection.release();
  }
});