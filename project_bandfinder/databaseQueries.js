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


async function getStats() {
    const conn = await getConnection();

    const [[users]] = await conn.execute(
        "SELECT COUNT(*) AS total FROM users"
    );

    const [[bands]] = await conn.execute(
        "SELECT COUNT(*) AS total FROM bands"
    );

    const [bands_per_city] = await conn.execute(
        "SELECT band_city AS city, COUNT(*) AS total FROM bands GROUP BY band_city"
    );

    const [[public_events]] = await conn.execute(
        "SELECT COUNT(*) AS total FROM public_events"
    );

    const [[private_events]] = await conn.execute(
        "SELECT COUNT(*) AS total FROM private_events"
    );


    // Sums all the earnings of the events that took place and are done
    const [[row]] = await conn.execute(
        `
        SELECT COUNT(*) AS total_events, IFNULL(SUM(price), 0) AS total_price
        FROM private_events
        WHERE status = 'done'
        `
    );

    // Calculating website's percentage seperately.
    const earned = row.total_price * 0.15;

    return {
        users: users.total,
        bands: bands.total,
        publicEvents: public_events.total,
        privateEvents: private_events.total,
        earnings: earned,
        bandsPerCity: bands_per_city
    };
}

module.exports = { getStats };