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

//add new reviwe
async function insertReview({ band_name, sender, review, rating }) {
    const conn = await getConnection();

    const sql = `
      INSERT INTO reviews (band_name, sender, review, rating, status, date_time)
      VALUES (?, ?, ?, ?, 'pending', NOW())
    `;
    const [result] = await conn.execute(sql, [
      band_name,
      sender,
      review,
      rating,
    ]);

    // return to auto-increment id
    return result.insertId;
}

async function getReviewsByStatus(status) {
  const conn = await getConnection();

  const [rows] = await conn.execute(
    `SELECT review_id, band_name, sender, review, rating, date_time, status
     FROM reviews
     WHERE status = ?
     ORDER BY date_time DESC`,
    [status]
  );

  return rows;
}

// get review with filter
async function getReviewsByFilters({ band_name, ratingFrom, ratingTo }) {
	const conn = await getConnection();

	const params = [];
	let sql = `
		SELECT review_id, band_name, sender, review, rating, status, date_time
		FROM reviews
		WHERE status = 'published'
	`;

	if (band_name && band_name !== 'all') {
		sql += ' AND band_name = ?';
		params.push(band_name);
	}

	if (ratingFrom != null) {
		sql += ' AND rating >= ?';
		params.push(ratingFrom);
	}

	if (ratingTo != null) {
		sql += ' AND rating <= ?';
		params.push(ratingTo);
	}

	sql += ' ORDER BY date_time DESC';

	const [rows] = await conn.execute(sql, params);
	return rows; // array from reviews
}

async function getPublishedReviewsForBand(band_name) {
	const conn = await getConnection();

	const [rows] = await conn.execute(
		`
		SELECT review_id, band_name, sender, review, rating, status, date_time
		FROM reviews
		WHERE band_name = ? AND status = 'published'
		ORDER BY date_time DESC
		`,
		[band_name]
	);

	return rows;
}

// get review using review_id
async function getReviewById(id) {
	const conn = await getConnection();

	const [rows] = await conn.execute(
		`
		SELECT review_id, band_name, sender, review, rating, status, date_time
		FROM reviews
		WHERE review_id = ?
		`,
		[id]
	);

	return rows[0] || null;
}

// change status review
async function updateReviewStatus(id, status) {
	const conn = await getConnection();

	const [result] = await conn.execute(
		`
		UPDATE reviews
		SET status = ?
		WHERE review_id = ?
		`,
		[status, id]
	);

	return result.affectedRows; // 0 or 1
}

// delete review
async function deleteReview(id) {
	const conn = await getConnection();

	const [result] = await conn.execute(
		`
		DELETE FROM reviews
		WHERE review_id = ?
		`,
		[id]
	);

	return result.affectedRows; // 0 or 1
}

module.exports = {
  insertReview,
  getReviewsByFilters,
  getReviewsByStatus,
  getPublishedReviewsForBand,
  getReviewById,
  updateReviewStatus,
  deleteReview,
};
