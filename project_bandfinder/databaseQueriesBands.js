const mysql = require('mysql2/promise');


let connection;

const RAPID_API_KEY = process.env.RAPID_API_KEY;
const rapid = "forward-reverse-geocoding.p.rapidapi.com";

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

// Helper
async function getBandByField(field, value) {
  const conn = await getConnection();

  const sql = `SELECT * FROM bands WHERE ${field} = ? LIMIT 1`;
  const [rows] = await conn.execute(sql, [value]);

  return rows[0] || null;
}

// New function to retrieve all bands
async function getAllBands() {
  try {
    const conn = await getConnection();
    const [rows] = await conn.query('SELECT * FROM bands');
    return rows;
  } catch (err) {
    throw new Error('DB error: ' + err.message);
  }
}

async function getBandByCredentials(username, password) {
  try {
    const conn = await getConnection();

    const selectQuery = `
      SELECT * FROM bands
      WHERE username = ? AND password = ?
    `;

    const [rows] = await conn.execute(selectQuery, [username, password]);

    return rows; // returns an array of matching bands (likely 0 or 1)
  } catch (err) {
    throw new Error('DB error: ' + err.message);
  }
}


async function updateBand(username, newBandName) {
  try {
    const conn = await getConnection();

    const updateQuery = `
      UPDATE users
      SET band_name = ?
      WHERE username = ?
    `;

    const [result] = await conn.execute(updateQuery, [newBandName, username]);

    if (result.affectedRows === 0) {
      return 'No band found with that username.';
    }

    return 'Firstname updated successfully.';
  } catch (err) {
    throw new Error('DB error: ' + err.message);
  }
}

async function updateBandProfile(username, data) {
  try {
    const conn = await getConnection();

    const updateQuery = `
      UPDATE bands
      SET password = ?,
        band_name = ?,
        music_genres = ?,
        band_description = ?,
        members_number = ?,
        foundedYear = ?,
        band_city = ?,
        telephone = ?,
        webpage = ?,
        photo = ?
      WHERE username = ?
    `;

    const {
      password, band_name, music_genres, band_description,
      members_number, foundedYear, band_city, telephone, webpage, photo
    } = data

    const [result] = await conn.execute(updateQuery, [password, band_name, music_genres, band_description,
      members_number, foundedYear, band_city, telephone, webpage, photo, username]);

    if (result.affectedRows === 0) {
      return 'No band found with that username.';
    }

    return 'Changes made successfully.';
    
  } catch (err) {
    throw new Error('DB error: ' + err.message);
  }
}

async function deleteBand(username) {
  try {
    const conn = await getConnection();

    const deleteQuery = `
      DELETE FROM bands
      WHERE username = ?
    `;

    const [result] = await conn.execute(deleteQuery, [username]);

    if (result.affectedRows === 0) {
      return 'No band found with that username.';
    }

    return 'User deleted successfully.';
  } catch (err) {
    throw new Error('DB error: ' + err.message);
  }
}

async function searchBands({ genre, year, city, username } = {}) {
  const conn = await getConnection();

  let sql = `
    SELECT band_id, username, band_name, music_genres, foundedYear, band_city, band_description, members_number, telephone, webpage, photo
    FROM bands
    WHERE 1=1
  `;
  const params = [];

  if (genre) {
    sql += " AND music_genres LIKE ?";
    params.push(`%${genre}%`);
  }

  if (year) {
    sql += " AND foundedYear = ?";
    params.push(Number(year));
  }

  if (city) {
    sql += " AND band_city LIKE ?";
    params.push(`%${city}%`);
  }

  if (username && username !== "undefined") {
    sql += ` AND username = ?`;
    params.push(username);
  }

  const [rows] = await conn.execute(sql, params);
  return rows;
}

// Helper that gets the lat and lon of public event from address.
async function geocodeRapid(address) {
  if (!address || !address.trim() || !RAPID_API_KEY) return null;

  const url =
    "https://forward-reverse-geocoding.p.rapidapi.com/v1/search?q=" +
    encodeURIComponent(address) +
    "&accept-language=en&polygon_threshold=0.0&limit=1";

  try {
    const resp = await fetch(url, {
      headers: {
        "x-rapidapi-host": rapid,
        "x-rapidapi-key": RAPID_API_KEY,
      },
    });

    if (!resp.ok) return null;
    const arr = await resp.json();
    if (!Array.isArray(arr) || arr.length === 0) return null;

    const lat = parseFloat(arr[0].lat);
    const lon = parseFloat(arr[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

    return { lat, lon };
  } catch {
    return null;
  }
}

async function createPublicEventForBand(band_username, data) {
  const conn = await getConnection();
  console.log("Trying to create public event for band:", band_username);

  // first find matching id to username
  const [[bandRow]] = await conn.execute(
    "SELECT band_id FROM bands WHERE username = ?",
    [band_username]
  );

  if (!bandRow) return "Band not found.";

  //  Build a geocoding query from user-provided fields
  const addressLine = (data.event_address || "").trim();
  const city = (data.event_city || "").trim();

  const fullAddress = `${addressLine}, ${city}, Greece`.replace(/^,\s*|,\s*,/g, "").trim();
  const cityOnly = city ? `${city}, Greece` : "";

  //  Geocode: try full address first, then city-only fallback
  let geo = await geocodeRapid(fullAddress);
  if (!geo && cityOnly) geo = await geocodeRapid(cityOnly);

  if (!geo) return "Geocoding failed."; // <— important so distance/map always works

  await conn.execute(
    `
    INSERT INTO public_events
      (band_id, event_type, event_datetime, event_description, participants_price,
       event_city, event_address, event_lat, event_lon)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      bandRow.band_id,
      data.event_type,
      data.event_datetime,
      data.event_description,
      data.participants_price,
      data.event_city,
      data.event_address,
      geo.lat,
      geo.lon
    ]
  );

  return "Created public event";
}

async function isBandAvailable(bandId, date) {
  const conn = await getConnection();

  const sql = `
    SELECT 'public' AS src, public_event_id AS id, event_datetime
    FROM public_events
    WHERE band_id = ?
      AND event_datetime >= CONCAT(?, ' 00:00:00')
      AND event_datetime <  DATE_ADD(CONCAT(?, ' 00:00:00'), INTERVAL 1 DAY)

    UNION ALL

    SELECT 'private' AS src, private_event_id AS id, event_datetime
    FROM private_events
    WHERE band_id = ?
      AND event_datetime >= CONCAT(?, ' 00:00:00')
      AND event_datetime <  DATE_ADD(CONCAT(?, ' 00:00:00'), INTERVAL 1 DAY)

    LIMIT 1
  `;

  const params = [bandId, date, date, bandId, date, date];
  const [rows] = await conn.execute(sql, params);

  return rows.length === 0; // true = available, false = not available
}

async function getAvailableBandsByDate(date) {
  const conn = await getConnection();

  const sql = `
    SELECT b.*
    FROM bands b
    WHERE NOT EXISTS (
      SELECT 1 FROM public_events pe
      WHERE pe.band_id = b.band_id
        AND pe.event_datetime >= CONCAT(?, ' 00:00:00')
        AND pe.event_datetime <  DATE_ADD(CONCAT(?, ' 00:00:00'), INTERVAL 1 DAY)
    )
    AND NOT EXISTS (
      SELECT 1 FROM private_events pr
      WHERE pr.band_id = b.band_id
        AND pr.event_datetime >= CONCAT(?, ' 00:00:00')
        AND pr.event_datetime <  DATE_ADD(CONCAT(?, ' 00:00:00'), INTERVAL 1 DAY)
    )
    ORDER BY b.band_name ASC
  `;

  const [rows] = await conn.execute(sql, [date, date, date, date]);
  return rows;
}

async function getUpcomingPublicEventsForBand(bandId, limit = 3) {
  const conn = await getConnection();
  const [rows] = await conn.execute(
    `
    SELECT public_event_id, event_type, event_datetime, event_city, event_address, participants_price
    FROM public_events
    WHERE band_id = ? AND event_datetime > NOW()
    ORDER BY event_datetime ASC
    LIMIT ?
    `,
    [bandId, Number(limit)]
  );
  return rows;
}

async function getPastPublicEventsForBand(bandId, limit = 3) {
  const conn = await getConnection();

  const [rows] = await conn.execute(
    `
    SELECT
      public_event_id,
      event_type,
      event_datetime,
      event_city,
      event_address,
      participants_price
    FROM public_events
    WHERE band_id = ?
      AND event_datetime < NOW()
    ORDER BY event_datetime DESC
    LIMIT ?
    `,
    [Number(bandId), Number(limit)]
  );

  return rows;
}



module.exports = {getAllBands, getBandByCredentials, updateBand, updateBandProfile, getBandByField,
	deleteBand, searchBands, createPublicEventForBand, isBandAvailable, getAvailableBandsByDate, getUpcomingPublicEventsForBand, getPastPublicEventsForBand};