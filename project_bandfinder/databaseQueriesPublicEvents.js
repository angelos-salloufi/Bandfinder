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

async function searchPublicEvents({ date, city, genre }) {
    const conn = await getConnection();

    let sql = `
        SELECT
        pe.public_event_id,
        b.band_name,
        b.music_genres,
        pe.event_type,
        pe.event_datetime,
        pe.event_description,
        pe.participants_price,
        pe.event_city,
        pe.event_address
        FROM public_events pe
        JOIN bands b ON b.band_id = pe.band_id
        WHERE pe.event_datetime > NOW()
    `;

    const params = [];

    if (city) {
        sql += ` AND pe.event_city LIKE ?`;
        params.push(`%${city}%`);
    }

    if (genre) {
        sql += ` AND b.music_genres LIKE ?`;
        params.push(`%${genre}%`);
    }

    // YYYY-MM-DD
    if (date) {
        sql += ` AND DATE(pe.event_datetime) = ?`;
        params.push(date);
    }

    sql += ` ORDER BY pe.event_datetime ASC`;

    const [rows] = await conn.execute(sql, params);
    return rows;
}

module.exports = { searchPublicEvents };