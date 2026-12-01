const express = require('express');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const app = express();
const PORT = 3000;
const path = require("path");

// gemini
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const ai = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

const { getConnection, initDatabase, dropDatabase } = require('./database');
const { insertUser, insertBand, insertMessage, insertPublicEvent, insertPrivateEvent } = require('./databaseInsert');
const { users, bands, public_events, private_events, reviews, messages } = require('./resources');
const { getAllUsers, getUserByCredentials, updateUser, updateUserProfile, deleteUser, checkDuplicates, getUserIdByUsername } = require('./databaseQueriesUsers');
const { getAllBands, getBandByCredentials, updateBand, updateBandProfile, deleteBand, getPastPublicEventsForBand,
	searchBands, createPublicEventForBand, isBandAvailable, getAvailableBandsByDate, getUpcomingPublicEventsForBand, getBandByField } = require('./databaseQueriesBands');
const { insertReview, getReviewsByFilters, getReviewsByStatus, getReviewById, updateReviewStatus, deleteReview, getPublishedReviewsForBand } = require('./databaseReviews');
const { getStats } = require('./databaseQueries');
const { searchPublicEvents } = require('./databaseQueriesPublicEvents');
const { getPrivateEventsByUserId, getPrivateEventsForBand, getPendingPrivateEventsForBand, bandDecidePrivateEvent, 
	getToBeDonePrivateEventsByUserId, getToBeDonePrivateEventsForBand
} = require('./databaseQueriesPrivateEvents');
const { getMessagesByPrivateEventId } = require('./databaseQueriesMessages');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.text());

app.use(express.static('public'));

const https = require("https"); 

app.locals.activeUsers = 0;
app.use(session({
	secret: 'hy359',
	resave: false,
	saveUninitialized: true,
	cookie: { secure: false }
}));
app.use(cookieParser());


app.get("/", (req, res) => {
	res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/initdb', async (req, res) => {
	try {
		const result = await initDatabase();
		res.send(result);
	} catch (error) {
		res.status(500).send(error.message);
	}
});

app.get('/dropdb', async (req, res) => {
	try {
		const message = await dropDatabase();
		res.send(message);
	} catch (error) {
		res.status(500).send(error.message);
	}
});

app.get('/users', async (req, res) => {
	try {
		const users = await getAllUsers();
		res.json(users);
	} catch (error) {
		res.status(500).send(error.message);
	}
});

app.post('/registerUser', async (req, res) => {
	console.log(req.body);
	const user = req.body;

	const duplicate = await checkDuplicates(user.username, user.email);
	if (duplicate.length > 0) {
		console.log("Duplicate found!");
		res.status(403).json({
			error: 'Username or Email, already exists in the database.',
		});
	} else {
		console.log("Trying to insert user in the database.");
		insertUser(user);
		console.log("Successfully inserted user in the database.");
		res.status(200).json(user);
	}
});

app.post('/loginUser', async (req, res) => {
	const { username, password } = req.body;

	const user = await getUserByCredentials(username, password);
	if (user.length > 0) {
		console.log("Trying to log in as user: ", username);
		console.log(user[0]);

		req.session.user = { 
			username: username,
			type: "user"
		};


		app.locals.activeUsers++;
		res.status(200).json({ message: "Login successful", user: req.session.user });
	} else {
		res.status(403).json({
			error: 'Wrong credentials',
		});
		console.log("User with username: " + username + " was not found in the database.");

	}
});

app.put('/updateUser', async (req, res) => {
	console.log("UPDATE USER: Trying to update user fields.")
	console.log("SESSION USER:", req.session.user);
	console.log("BODY:", req.body);

	const clean = v => (v === undefined || v === "") ? null : v;

	const up = await updateUserProfile(req.session.user.username, {
		password: clean(req.body.password),
		firstname: clean(req.body.firstname),
		lastname: clean(req.body.lastname),
		birthdate: clean(req.body.birthdate),
		gender: clean(req.body.gender),
		country: clean(req.body.country),
		city: clean(req.body.city),
		address: clean(req.body.address),
		telephone: clean(req.body.telephone)
	});

	if( up.length > 0) {
		console.log("/updateUser: Successfully Updated user's credentials.");
		res.status(200);
	}  else {
		res.status(403).json({
			error: 'Bad credentials to update.',
		});
		console.log("couldn't update credentials.");
	}
});

app.post('/registerBand', async (req, res) => {
	console.log(req.body);
	const band = req.body;

	const duplicate = await checkDuplicates(band.username, band.email);
	if (duplicate.length > 0) {
		console.log("Duplicate found!")
		res.status(403).json({
			error: 'Username or Email, already exists in the database.',
		});
	} else {
		console.log("Trying to insert band in the database.");
		insertBand(band);
		console.log("Successfully inserted band in the database.");
		res.status(200).json(band);
	}
});

app.post('/loginBand', async (req, res) => {
	const { username, password } = req.body;

	const band = await getBandByCredentials(username, password);
	if (band.length > 0) {
		console.log("Trying to log in as band: ", username);
		console.log(band[0]);

		req.session.user = { 
			username: username,
			type: "band"
		};

		app.locals.activeUsers++;

		res.status(200).json({ message: "Login successful", user: req.session.user });
	} else {
		res.status(403).json({
			error: 'Wrong credentials',
		});
		console.log("Band with username: " + username + " was not found in the database.");

	}
});

app.put('/updateBand', async (req, res) => {
	console.log("UPDATE BAND: Trying to update band fields.")
	console.log("SESSION BAND:", req.session.user);
	console.log("BODY:", req.body);

	const clean = v => (v === undefined || v === "") ? null : v;

	const up = await updateBandProfile(req.session.user.username, {
		password: clean(req.body.password),
		band_name: clean(req.body.band_name),
		music_genres: clean(req.body.music_genres),
		band_description: clean(req.body.band_description),
		members_number: clean(req.body.members_number),
		foundedYear: clean(req.body.foundedYear),
		band_city: clean(req.body.band_city),
		telephone: clean(req.body.telephone),
		webpage: clean(req.body.webpage),
		photo: clean(req.body.photo)
	});

	if( up.length > 0) {
		console.log("/updateBand: Successfully updated band");
		res.status(200);
	}  else {
		res.status(403).json({
			error: 'Bad credentials to update.',
		});
		console.log("couldn't update credentials.");
	}


});

app.post('/loginAdmin', async (req, res) => {
	const { username, password } = req.body;

	const admin = await getUserByCredentials(username, password);
	if (admin.length > 0) {
		console.log("Trying to log in as admin: ", username);

		if(username !== 'admin') {
			console.log("Trying to login from admin page but not an admin.");
			res.status(403).json({error: 'Not an admin, bad username',});
		}

		req.session.user = { 
			username: username,
			type: "admin"
		};

		app.locals.activeUsers++;

		res.status(200).json({ message: "Login successful", user: req.session.user });
	} else {
		res.status(403).json({
			error: 'Wrong credentials',
		});
		console.log("Admin was not found in the database.");

	}
});

app.post('/logout', (req, res) => {
	if (req.session != undefined && req.session.user != null) {
		req.session.destroy();
		app.locals.activeUsers--;
		res.status(200).json("Successful Logout");
	}
	else {
		res.status(403).json("Error");
	}
});

app.get('/login', (req, res) => {
	if (req.session != undefined && req.session.user != null) {
		console.log("Currently logged in.");
		res.status(200).json({ message: "Currently logged in", user: req.session.user });
	} else {
		console.log("Not logged in!");
		res.status(403).json("Not logged in");
	}
});

app.delete("/admin/users/:username", async (req, res) => {
    if (!req.session.user || req.session.user.type !== "admin") {
      return res.status(403).json({ error: "Forbidden, not an admin" });
    }

    try {
      const msg = await deleteUser(req.params.username);
	  console.log("Successfully deleted user", username);
      return res.status(200).json({ message: msg });
    } catch (err) {
	  console.log("Successfully deleted user", username);
      return res.status(500).json({ error: err.message });
    }
});

// Reviews API

// helper


// add review 
app.post('/review', async (req, res) => {
	try {
		if (!req.session.user || !req.session.user.username) {
			return res.status(401).json({
				error: 'Πρέπει να είστε συνδεδεμένος για να αφήσετε κριτική.',
			});
		}

		const { band_name, review, rating } = req.body || {};

		// sender is always the currently logged-in user
		const senderFinal = String(req.session.user.username).trim();

		if (!band_name || !review || rating == null) {
			return res.status(400).json({
				error: 'Λείπουν υποχρεωτικά πεδία (band_name, review, rating).',
			});
		}

		// check rating value
		const ratingInt = parseInt(rating, 10);
		if (Number.isNaN(ratingInt) || ratingInt < 1 || ratingInt > 5) {
			return res.status(406).json({
				error: 'Το rating πρέπει να είναι ακέραιος αριθμός 1–5.',
			});
		}

		// check that band exists
		const bands = await getBandByField('band_name', band_name);
		if (!bands || bands.length === 0) {
			return res.status(403).json({
				error: 'Η μπάντα δεν υπάρχει στη βάση.',
			});
		}

		// enter database status=pending
		const newId = await insertReview({
		band_name,
		sender: senderFinal,
		review,
		rating: ratingInt,
		});

		return res.status(201).json({
		message: 'Το review καταχωρήθηκε με status=pending.',
		review: {
			review_id: newId,
			band_name,
			sender: senderFinal,
			review,
			rating: ratingInt,
			status: 'pending',
		},
		});
	} catch (err) {
		console.error('POST /review error:', err);
		return res.status(500).json({ error: 'Σφάλμα server.' });
	}
});

// get reviews
app.get('/reviews/:band_name', async (req, res) => {
	try {
		const { band_name } = req.params;
		let { ratingFrom, ratingTo } = req.query;

		let fromInt = null;
		let toInt = null;

		// if given ratingFrom or ratingTo we check
		if (ratingFrom !== undefined) {
			fromInt = parseInt(ratingFrom, 10);
			if (Number.isNaN(fromInt) || fromInt < 1 || fromInt > 5) {
				return res.status(406).json({
				error: 'ratingFrom πρέπει να είναι ακέραιος 1–5.',
				});
			}
		}

		if (ratingTo !== undefined) {
			toInt = parseInt(ratingTo, 10);
			if (Number.isNaN(toInt) || toInt < 1 || toInt > 5) {
				return res.status(406).json({
				error: 'ratingTo πρέπει να είναι ακέραιος 1–5.',
				});
			}
		}

		if (fromInt != null && toInt != null && fromInt > toInt) {
			return res.status(406).json({
				error: 'ratingFrom πρέπει να είναι <= ratingTo.',
			});
		}

		// if band_name != all we can check that band exists
		if (band_name !== 'all') {
			const bands = await getBandByField('band_name', band_name);
			if (!bands || bands.length === 0) {
				return res.status(403).json({
				error: 'Η μπάντα δεν υπάρχει στη βάση.',
				});
			}
		}

		const reviews = await getReviewsByFilters({
		band_name,
		ratingFrom: fromInt,
		ratingTo: toInt,
		});

		return res.status(200).json({
		count: reviews.length,
		reviews,
		});
	} catch (err) {
		console.error('GET /reviews/:band_name error:', err);
		return res.status(500).json({ error: 'Σφάλμα server.' });
	}
});

//reviewStatus
app.put('/reviewStatus/:review_id/:status', async (req, res) => {
	try {
		const { review_id, status } = req.params;

		const idInt = parseInt(review_id, 10);
		if (Number.isNaN(idInt) || idInt <= 0) {
			return res.status(406).json({ error: 'Μη έγκυρο review_id.' });
		}

		const allowed = ['pending', 'published', 'rejected'];
		if (!allowed.includes(status)) {
			return res.status(406).json({
				error: 'Το status πρέπει να είναι ένα από: pending, published, rejected.',
			});
		}

		const existing = await getReviewById(idInt);
		if (!existing) {
			return res.status(403).json({
				error: 'To review_id δεν βρέθηκε.',
			});
		}

		const affected = await updateReviewStatus(idInt, status);
		if (affected === 0) {
			return res.status(500).json({
				error: 'Αποτυχία ενημέρωσης status.',
			});
		}

		return res.status(200).json({
		message: `Το status του review #${idInt} ενημερώθηκε σε ${status}.`,
		});
	} catch (err) {
		console.error('PUT /reviewStatus error:', err);
		return res.status(500).json({ error: 'Σφάλμα server.' });
	}
});

// reviewDeletion
app.delete('/reviewDeletion/:review_id', async (req, res) => {
	try {
		const { review_id } = req.params;

		const idInt = parseInt(review_id, 10);
		if (Number.isNaN(idInt) || idInt <= 0) {
			return res.status(406).json({ error: 'Μη έγκυρο review_id.' });
		}

		const existing = await getReviewById(idInt);
		if (!existing) {
			return res.status(403).json({
				error: 'To review_id δεν βρέθηκε.',
			});
		}

		const affected = await deleteReview(idInt);
		if (affected === 0) {
			return res.status(500).json({
				error: 'Αποτυχία διαγραφής review.',
			});
		}

		return res.status(200).json({
		message: `Το review #${idInt} διαγράφηκε επιτυχώς.`,
		});
	} catch (err) {
		console.error('DELETE /reviewDeletion error:', err);
		return res.status(500).json({ error: 'Σφάλμα server.' });
	}
});

// Gets pending reviews.
app.get("/admin/reviews", async (req, res) => {
	if (!req.session.user || req.session.user.type !== "admin") {
		return res.status(403).json({ error: "Forbidden, not an admin" });
	}

	const status = (req.query.status);
	console.log("Looking for reviews with status: ", status);

	try {
		const reviews = await getReviewsByStatus(status);
		console.log(reviews);
		console.log("Successfully got reviews with desired status.");
		return res.status(200).json(reviews);
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});

// Updating status
app.put("/admin/reviews/:id/status", async (req, res) => {
	if (req.session.user.type !== "admin") {
		return res.status(403).json({ error: "Forbidden, not an admin" });
	}

	const id = Number(req.params.id);
	const status = String(req.body.status);

	try {
		const up = await updateReviewStatus(id, status);
		if (!up)
			return res.status(404).json({ error: "Review not found" });
		return res.status(200).json({ message: "Updated status of review" });
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});

app.get("/admin/stats", async (req, res) => {
	if (req.session.user.type !== "admin") {
    	return res.status(403).json({ error: "Forbidden, not an admin" });
  	}

	try {
		const stats = await getStats();
		return res.status(200).json(stats);
  	} catch (err) {
    	return res.status(500).json({ error: err.message });
  	}
});

app.get("/bands/search", async (req, res) => {
	try {
		const { genre, year, city } = req.query;

		const bands = await searchBands({
			genre: genre?.trim() || null,
			year: year?.trim() || null,
			city: city?.trim() || null
		});

		return res.status(200).json(bands);
	} catch (err) {
		return res.status(500).json({ error: err.message });
 	}
});

app.get("/bands/search-with-profile", async (req, res) => {
	try {
		const { genre, year, city, username } = req.query;

		const bands = await searchBands({
			genre: genre?.trim() || null,
			year: year?.trim() || null,
			city: city?.trim() || null,
			username: username?.trim() || null
		});

		const out = [];
		for (const b of bands) {
			const reviews = await getPublishedReviewsForBand(b.band_name);
			const upcoming = await getUpcomingPublicEventsForBand(b.band_id, 5);
			const past = await getPastPublicEventsForBand(b.band_id, 5);
			const privateBookings = await getPrivateEventsForBand(b.band_id, 5);

			const avg = reviews.length
				? (reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length)
				: null;

			out.push({
				band: b,
				reviews: { count: reviews.length, avgRating: avg, latest: reviews.slice(0, 5) },
				upcomingPublicEvents: upcoming,
				pastPublicEvents: past,
				privateBookings: privateBookings.map(pe => ({
				private_event_id: pe.private_event_id,
				event_datetime: pe.event_datetime
				}))
			});
		}

		return res.status(200).json(out);
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});

app.get('/public-events/search', async (req, res) => {
	try {
		const date = req.query.date?.trim() || null;
		const city = req.query.city?.trim() || null;
		const genre = req.query.genre?.trim() || null;

		const events = await searchPublicEvents({ date, city, genre });
		return res.status(200).json(events);
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});

app.post("/band/public-events", async (req, res) => {
	try {
		const band_username = req.session.user.username;
		console.log("Trying to create a public event: ", band_username);

		const u = await createPublicEventForBand(band_username, req.body);

		if (u === "Band not found.")
		return res.status(404).json({ error: u });

		if (u === "Geocoding failed.")
		return res.status(400).json({ error: "Could not locate the event address/city on the map." });

		return res.status(201).json({ message: "Public event created" });
	} catch (err) {
		return res.status(500).json({ error: err.message });
	}
});

// LLM
app.post('/api/llm/music', async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({
        error: "Missing GEMINI_API_KEY. Add it in a .env file or environment variable."
      });
    }

    const question = String(req.body?.prompt || "").trim();
    if (!question) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    // make sure AI is used for music
    const finalPrompt =
      `You are an assistant for music questions ONLY.
If the user asks something unrelated to music, inform him that you can only answer music related questions.
Answer clearly and briefly in Greek unless the user uses English.

User question: ${question}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: finalPrompt,
    });

    const text =
      (response && response.text) ? response.text :
      (response?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "");

    return res.json({ text });
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    return res.status(500).json({ error: "Failed to generate content" });
  }
});

// sql helper
function validateSelectSQL(sql) {
  if (!sql) return { ok: false, reason: "Empty SQL" };
  const s = sql.trim();

  if (!/^select\s/i.test(s)) return { ok: false, reason: "Only SELECT queries are allowed" };
  if (s.includes(";")) return { ok: false, reason: "Semicolons are not allowed" };

  const forbidden = /\b(insert|update|delete|drop|alter|create|truncate|grant|revoke)\b/i;
  if (forbidden.test(s)) return { ok: false, reason: "Forbidden SQL keyword detected" };

  // block selecting passwords
  const sensitive = /\bpassword\b/i;
  if (sensitive.test(s)) return { ok: false, reason: "Selecting password is not allowed" };

  return { ok: true };
}


// sql search
app.post('/api/ai/nl2sql', async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({
        error: "Missing GEMINI_API_KEY. Add it in .env or environment variable."
      });
    }

    const question = String(req.body?.question || "").trim();
    if (!question) return res.status(400).json({ error: "question is required" });

    const schemaHint = `
You have a MySQL database with these tables and columns:

users(
  user_id, username, email, password, firstname, lastname, birthdate, gender,
  country, city, address, telephone, lat, lon
)

bands(
  band_id, username, email, password, band_name, music_genres, band_description,
  members_number, foundedYear, band_city, telephone, webpage, photo
)

reviews(
  review_id, band_name, sender, review, rating, date_time, status
) -- band_name references bands(band_name)

public_events(
  public_event_id, band_id, event_type, event_datetime, event_description,
  participants_price, event_city, event_address, event_lat, event_lon
) -- band_id references bands(band_id)

private_events(
  private_event_id, band_id, price, status, band_decision, user_id, event_type,
  event_datetime, event_description, event_city, event_address, event_lat, event_lon
) -- band_id references bands(band_id), user_id references users(user_id)

messages(
  message_id, private_event_id, message, sender, recipient, date_time
) -- private_event_id references private_events(private_event_id)

Rules:
- Generate ONE SQL query only.
- Must be a single SELECT (no semicolons).
- Must include LIMIT 50.
- Avoid selecting sensitive columns: do NOT select users.password or bands.password.
- Use LIKE for partial matches when user writes text filters.
- If searching bands by genre, use bands.music_genres LIKE '%rock%'.
- If searching bands by city, use bands.band_city LIKE '%...%'.
- If searching public events by city, use public_events.event_city LIKE '%...%'.
- If dates are mentioned, use public_events.event_datetime or private_events.event_datetime.
Return ONLY JSON: {"sql":"...","explanation":"..."}.
`;

    const prompt = `
Convert the user request into a SAFE SQL SELECT for the schema.
Output ONLY JSON with keys sql and explanation.

${schemaHint}

User request (Greek): "${question}"
`;

    let sql = "";
    let explanation = "";

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const text =
        (response && response.text) ? response.text :
        (response?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "");

      const cleaned = text.replace(/```json|```/g, "").trim();
      const obj = JSON.parse(cleaned);

      sql = String(obj.sql || "").trim();
      explanation = String(obj.explanation || "").trim();
    } catch (err) {
      throw err;
    }

    const check = validateSelectSQL(sql);
    if (!check.ok) return res.status(400).json({ error: `Unsafe SQL: ${check.reason}`, sql });

    const conn = await getConnection();
    const [rows] = await conn.query(sql);

    return res.json({ sql, explanation, rows });

  } catch (error) {
    console.error("NL2SQL error:", error);
    return res.status(500).json({ error: "Failed to run AI search" });
  }
});

app.get("/user/available-bands", async (req, res) => {
	try {
		const date = String(req.query.date || "").trim();
		if (!date) return res.status(400).json({ error: "No date on available bands" });

		const bands = await getAvailableBandsByDate(date);

		// extra info per band
		const enriched = [];
		for (const b of bands) {
		const reviews = await getPublishedReviewsForBand(b.band_name); // already exists
		const upcoming = await getUpcomingPublicEventsForBand(b.band_id, 3);

		const avg =
			reviews.length === 0
			? null
			: (reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length);

		enriched.push({
			band: b,
			reviews: {
			count: reviews.length,
			avgRating: avg,
			latest: reviews.slice(0, 3),
			},
			upcomingPublicEvents: upcoming,
		});
		}

		return res.json({ date, count: enriched.length, bands: enriched });
	} catch (err) {
			console.error(err);
			return res.status(500).json({ error: "Server error" });
	}
});


// TODO:: CREATE PRIVATE EVENT REQUESTED . (BAPTISM/WEDDING/PARTY) 
app.post("/user/request-private-event", async (req, res) => {
	try {
		const { band_id, event_type, date, event_city, event_address, event_description } = req.body;

		if (!band_id || !event_type || !date) {
			return res.status(400).json({ error: "band_id, event_type, date are required" });
		}

		const prices = { baptism: 700, wedding: 1000, party: 500 };
		const price = prices[event_type];
		if (!price) return res.status(400).json({ error: "Invalid event_type" });

		const userId = await getUserIdByUsername(req.session.user.username);
		if (!userId) return res.status(400).json({ error: "User not found" });

		await insertPrivateEvent({
			band_id: Number(band_id),
			price,
			status: "requested",
			band_decision: "pending",
			user_id: userId,
			event_type,
			event_datetime: `${date} 00:00:00`,
			event_description: event_description || "Private event request",
			event_city: event_city || "Unknown",
			event_address: event_address || "Unknown",
			event_lat: null,
			event_lon: null,
		});

		return res.status(201).json({ message: "Request for private event submitted" });
	} catch (err) {
		console.error(err);
		return res.status(500).json({ error: "Server error" });
	}
});

app.get("/user/my-private-events", async (req, res) => {
	try {
		const username = req.session.user.username;

		const userId = await getUserIdByUsername(username);
		if (!userId) return res.status(400).json({ error: "User not found" });

		const events = await getPrivateEventsByUserId(userId);

		return res.json({ events });
	} catch (err) {
		console.error(err);
		return res.status(500).json({ error: "Error on my-private-events" });
	}
});



// helper for distance calculation using api
function truewayMatrix(lat, lon, destinations) {
	return new Promise((resolve, reject) => {
		const origins = `${lat},${lon}`;
		const destStr = destinations.map(d => `${d.lat},${d.lon}`).join(";");

		const path =
		`/CalculateDrivingMatrix?origins=${encodeURIComponent(origins)}` +
		`&destinations=${encodeURIComponent(destStr)}`;

		const options = {
			hostname: "trueway-matrix.p.rapidapi.com",
			path,
			method: "GET",
			headers: {
				"x-rapidapi-host": "trueway-matrix.p.rapidapi.com",
				"x-rapidapi-key": "a733e335aamsh707f1f99d6b6911p18b10fjsn49e00bf13e30"
			}
		};

		const req = https.request(options, (res) => {
		let data = "";
		res.on("data", (chunk) => (data += chunk));
		res.on("end", () => {
			try {
			resolve(JSON.parse(data));
			} catch (e) {
			reject(new Error("Bad JSON from TrueWay"));
			}
		});
		});

		req.on("error", reject);
		req.end();
	});
}


app.get("/user/public-events-by-distance", async (req, res) => {
	try {
		const username = req.session.user.username;

		// home coords
		const conn = await getConnection();
		const [urows] = await conn.execute(
			"SELECT lat, lon FROM users WHERE username = ? LIMIT 1",
			[username]
		);
		if (!urows.length) return res.status(400).json({ error: "User not found" });

		const homeLat = urows[0].lat;
		const homeLon = urows[0].lon;

		if (homeLat == null || homeLon == null) {
			return res.status(400).json({ error: "User home coordinates not set" });
		}

		// Getting public events' coords
		const [events] = await conn.execute(
			`SELECT public_event_id, band_id, event_type, event_datetime, event_city, event_address,
					event_description, participants_price, event_lat, event_lon
			FROM public_events
			WHERE event_datetime >= NOW()`
		);

	    const validEvents = events.filter(e => e.event_lat && e.event_lon);
		if (!validEvents.length) return res.json({ events: [] });

		// distance matrix
		const matrix = await truewayMatrix(
			homeLat,
			homeLon,
			validEvents.map(e => ({ lat: e.event_lat, lon: e.event_lon }))
		);

		const distances = matrix.distances[0];
		const durations = matrix.durations?.[0];

		// attach distances
		const enriched = validEvents.map((ev, i) => ({
		...ev,
		distance_m: distances[i],
		duration_s: durations ? durations[i] : null
		}));

		enriched.sort((a, b) => a.distance_m - b.distance_m);

		res.json({ events: enriched });

	} catch (err) {
		console.error(err);
		res.status(500).json({ error: "Server error" });
	}
});

app.get("/band/pending-private-events", async (req, res) => {
  try {
    const username = req.session.user.username;

    const conn = await getConnection();
    const [brows] = await conn.execute(
      "SELECT band_id FROM bands WHERE username = ? LIMIT 1",
      [username]
    );

    if (!brows.length) return res.status(400).json({ error: "Band not found" });

    const bandId = brows[0].band_id;
    const events = await getPendingPrivateEventsForBand(bandId);

    return res.json({ events });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

app.put("/band/private-events/:id/decision", async (req, res) => {
  try {
    const username = req.session.user.username;
    const privateEventId = req.params.id;

    const { decision, reason } = req.body; // decision = "accept" or "reject"
    if (decision !== "accept" && decision !== "reject") {
      return res.status(400).json({ error: "Invalid decision" });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: "Reason is required" });
    }

    const conn = await getConnection();
    const [brows] = await conn.execute(
      "SELECT band_id FROM bands WHERE username = ? LIMIT 1",
      [username]
    );
    if (!brows.length) return res.status(400).json({ error: "Band not found" });

    const bandId = brows[0].band_id;

    const affected = await bandDecidePrivateEvent({
      bandId,
      privateEventId,
      decision,
      reason
    });

    if (!affected) {
      return res.status(404).json({ error: "Event not found for this band" });
    }

    return res.json({ message: "Decision saved" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// FIXME: CHAT
async function ensureChatAccess(req, res, next) {
  try {
    const ctx = await getPrivateEventChatContext(req.params.id);
    if (!ctx) return res.status(404).json({ error: "Private event not found" });

    if (ctx.status !== "to-be-done") {
      return res.status(403).json({ error: "Chat is only available when event is to-be-done" });
    }

    // role/username can come from query GET or body POST
    const role = String(req.query.role || req.body?.role || "").trim();
    const username = String(req.query.username || req.body?.username || "").trim();

    const ok =
      (role === "user" && username === ctx.user_username) ||
      (role === "band" && username === ctx.band_username);

    if (!ok) return res.status(403).json({ error: "Forbidden" });

    req.chatContext = ctx;
    req.chatActor = { role, username };
    next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}

async function getPrivateEventChatContext(privateEventId) {
  const conn = await getConnection();

  const sql = `
    SELECT
      pe.private_event_id,
      pe.status,
      u.username AS user_username,
      b.username AS band_username,
      b.band_name AS band_name
    FROM private_events pe
    JOIN users u ON u.user_id = pe.user_id
    JOIN bands b ON b.band_id = pe.band_id
    WHERE pe.private_event_id = ?
    LIMIT 1
  `;

  const [rows] = await conn.execute(sql, [Number(privateEventId)]);
  return rows.length ? rows[0] : null;
}

// USER: list to-be-done private events (for chat)
app.get("/user/to-be-done-private-events", async (req, res) => {
  try {
    const userId = await getUserIdByUsername(req.session.user.username);
    if (!userId) return res.status(400).json({ error: "User not found" });

    const events = await getToBeDonePrivateEventsByUserId(userId);
    return res.json({ events });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// BAND: list to-be-done private events (for chat)
app.get("/band/to-be-done-private-events", async (req, res) => {
  try {
    const conn = await getConnection();
    const [brows] = await conn.execute(
      "SELECT band_id FROM bands WHERE username = ? LIMIT 1",
      [req.session.user.username]
    );
    if (!brows.length) return res.status(400).json({ error: "Band not found" });

    const bandId = brows[0].band_id;
    const events = await getToBeDonePrivateEventsForBand(bandId);
    return res.json({ events });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// GET messages for an event
app.get("/private-events/:id/messages", ensureChatAccess , async (req, res) => {
  try {
    const privateEventId = req.params.id;
    const messages = await getMessagesByPrivateEventId(privateEventId);
    return res.json({ event: req.chatContext, messages });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// POST message to an event
app.post("/private-events/:id/messages", ensureChatAccess , async (req, res) => {
  try {
    const privateEventId = req.params.id;
    const text = String(req.body?.message || "").trim();
    if (!text) return res.status(400).json({ error: "Message is required" });

    const me = req.session.user.username;
    const type = req.session.user.type;

    const userU = req.chatContext.user_username;
    const bandU = req.chatContext.band_username;

    const recipient = (type === "user") ? bandU : userU;

    await insertMessage({
      private_event_id: Number(privateEventId),
      message: text,
      sender: me,
      recipient,
      date_time: new Date()
    });

    return res.status(201).json({ message: "Sent" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

app.listen(PORT, () => {
	console.log(`Server is running at http://localhost:${PORT}`);
});
