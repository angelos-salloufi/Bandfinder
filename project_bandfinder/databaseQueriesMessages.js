const mysql = require('mysql2/promise');


let connection;

async function getConnection() {
  if (!connection) {
    connection = await mysql.createConnection({
      host: "localhost",
      port: 3306,
      user: "root",
      password: "",
      database: "HY359_2025",
    });
    console.log('MySQL connection established.');
  }
  return connection;
}

async function getMessagesByPrivateEventId(privateEventId) {
  const conn = await getConnection();

  const sql = `
    SELECT
      message_id,
      private_event_id,
      message,
      sender,
      recipient,
      date_time
    FROM messages
    WHERE private_event_id = ?
    ORDER BY date_time ASC, message_id ASC
  `;

  const [rows] = await conn.execute(sql, [Number(privateEventId)]);
  return rows;
}

module.exports = { getMessagesByPrivateEventId };