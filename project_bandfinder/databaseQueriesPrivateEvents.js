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

async function getPrivateEventsByUserId(userId) {
    const conn = await getConnection();

    const sql = `
        SELECT
        pe.private_event_id,
        pe.event_type,
        pe.event_datetime,
        pe.event_city,
        pe.event_address,
        pe.event_description,
        pe.price,
        pe.status,
        pe.band_decision,

        b.band_id,
        b.band_name,
        b.music_genres,
        b.band_city,
        b.photo AS band_photo
        FROM private_events pe
        JOIN bands b ON b.band_id = pe.band_id
        WHERE pe.user_id = ?
        ORDER BY pe.event_datetime DESC
    `;

    const [rows] = await conn.execute(sql, [userId]);
    return rows;
}

async function getPrivateEventsForBand(bandId, limit = 5) {
  const conn = await getConnection();

  const [rows] = await conn.execute(
    `
    SELECT
      private_event_id,
      event_datetime
    FROM private_events
    WHERE band_id = ?
    ORDER BY event_datetime DESC
    LIMIT ?
    `,
    [Number(bandId), Number(limit)]
  );

  return rows;
}

async function getPendingPrivateEventsForBand(bandId) {
  const conn = await getConnection();

  const [rows] = await conn.execute(
    `
    SELECT
      pe.private_event_id,
      pe.event_type,
      pe.event_datetime,
      pe.event_city,
      pe.event_address,
      pe.event_description,
      pe.price,
      pe.status,
      pe.band_decision,
      u.username AS user_username
    FROM private_events pe
    JOIN users u ON u.user_id = pe.user_id
    WHERE pe.band_id = ?
      AND (pe.status = 'requested' OR pe.band_decision = 'pending')
    ORDER BY pe.event_datetime ASC
    `,
    [Number(bandId)]
  );

  return rows;
}

async function bandDecidePrivateEvent({ bandId, privateEventId, decision, reason }) {
  const conn = await getConnection();

  const newStatus = decision === "accept" ? "to-be-done" : "rejected";

  const [result] = await conn.execute(
    `
    UPDATE private_events
    SET status = ?,
        band_decision = ?
    WHERE private_event_id = ?
      AND band_id = ?
    `,
    [newStatus, decision || "", Number(privateEventId), Number(bandId)]
  );

  return result.affectedRows; // 1 on success
}


// FIXME: chat 

async function getToBeDonePrivateEventsByUserId(userId) {
  const conn = await getConnection();

  const sql = `
    SELECT
      pe.private_event_id,
      pe.event_type,
      pe.event_datetime,
      pe.event_city,
      pe.event_address,
      pe.status,
      b.band_name,
      b.username AS band_username
    FROM private_events pe
    JOIN bands b ON b.band_id = pe.band_id
    WHERE pe.user_id = ?
      AND pe.status = 'to-be-done'
    ORDER BY pe.event_datetime ASC
  `;

  const [rows] = await conn.execute(sql, [Number(userId)]);
  return rows;
}

async function getToBeDonePrivateEventsForBand(bandId) {
  const conn = await getConnection();

  const sql = `
    SELECT
      pe.private_event_id,
      pe.event_type,
      pe.event_datetime,
      pe.event_city,
      pe.event_address,
      pe.status,
      u.username AS user_username
    FROM private_events pe
    JOIN users u ON u.user_id = pe.user_id
    WHERE pe.band_id = ?
      AND pe.status = 'to-be-done'
    ORDER BY pe.event_datetime ASC
  `;

  const [rows] = await conn.execute(sql, [Number(bandId)]);
  return rows;
}



module.exports = { getPrivateEventsByUserId, getPrivateEventsForBand, getPendingPrivateEventsForBand, bandDecidePrivateEvent, getToBeDonePrivateEventsByUserId, getToBeDonePrivateEventsForBand};