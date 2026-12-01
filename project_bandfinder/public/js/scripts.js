let lat = 0;
let lon = 0;
let map;

let role = "guest";
let logged_username;

function isLoggedIn() {
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            const response = JSON.parse(this.responseText);
            logged_username = response.user.username;
            role = response.user.type;
            console.log("isLoggedIn check// Logged in: ", role);
            
            refresh();
        } else {
            
        }
    };
    xhr.open('GET', "login");
    xhr.send();
}

$(document).ready(function () {
    isLoggedIn();
});

// role takes values {guest, user, band, admin}
function refreshNavbar() {
    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            document.getElementById("corresponding-navbar").innerHTML = this.responseText;

            if(role === "user" || role ==="band") {
                const logged_in_status = document.getElementById("logged-user");
            
                if(logged_username) {
                    logged_in_status.textContent = `Logged in as ${logged_username}`;
                }
            }
            if(role === "admin") setupAdminNavbarLinks();
            if(role === "guest"){
                loadHome();
                setupGuestNavbarLinks();
            }    
            if(role === "band")  setupBandNavbarLinks();
            if(role === "user")  setupUserNavbarLinks();
            
        }
    };
    xhttp.open("GET", `navbars/${role}Navbar.html`, true);
    xhttp.send();
}

function refresh() {
    refreshNavbar();
    switch(role) {
        case "guest":
            loadHome();    
            $("#form-div").hide();
        default:
            $("#form-div").hide();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    refreshNavbar();
});

// Admin Navlinks
function setupAdminNavbarLinks() {
  document.querySelectorAll("[admin-action]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const action = link.getAttribute("admin-action");

      switch (action) {
        case "users":
          loadUsers();
          break;
        case "stats":
          loadStats();
          break;
        case "reviews":
          loadPendingReviews();
          break;
        default:
          console.log("Unknown admin action:", action);
      }
    });
  });
}

function loadPendingReviews() {
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
    if (xhr.readyState === 4 && xhr.status === 200) {
        let reviews = JSON.parse(xhr.responseText);
        
        reviews = reviews.filter(r => r.review_id != null);
        
        const html = `
            <div class="container py-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h3 class="mb-0">Pending Reviews</h3>
            </div>

            ${reviews.length === 0 ? `
                <div class="alert alert-info">No pending reviews.</div>
            ` : `
                <div class="table-responsive">
                <table class="table table-striped align-middle">
                    <thead>
                    <tr>
                        <th>Band</th>
                        <th>Sender</th>
                        <th>Rating</th>
                        <th>Date</th>
                        <th style="min-width: 320px;">Review</th>
                        <th class="text-end">Actions</th>
                    </tr>
                    </thead>
                    <tbody>
                    ${reviews.map(r => `
                        <tr>
                        <td>${r.band_name}</td>
                        <td>${r.sender}</td>
                        <td>${r.rating}</td>
                        <td>${new Date(r.date_time).toLocaleString()}</td>
                        <td>${r.review}</td>
                        <td class="text-end">
                            <button class="btn btn-sm btn-success me-2"
                            data-review-id="${r.review_id}"
                            data-review-action="published">
                            Allow
                            </button>
                            <button class="btn btn-sm btn-danger"
                            data-review-id="${r.review_id}"
                            data-review-action="rejected">
                            Deny
                            </button>
                        </td>
                        </tr>
                    `).join("")}
                    </tbody>
                </table>
                </div>
            `}

            <div id="adminReviewsMsg" class="mt-3"></div>
            </div>
        `;

        const section = document.getElementById("corresponding-section");
        section.innerHTML = html;

        section.onclick = onReviewsClick;

        } else {
            console.log("Failed to load reviews:", xhr.status, xhr.responseText);
        }
    };

    xhr.open("GET", "/admin/reviews?status=pending");
    xhr.send();
}

function loadStats() {
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            const stats = JSON.parse(xhr.responseText);
            renderStats(stats);
        }
    };
    xhr.open("GET", "/admin/stats");
    xhr.send();
}

function renderStats(stats) {
    const section = document.getElementById("corresponding-section");

    section.innerHTML = `
    <div class="container py-4">
        <h3 class="mb-4">Band Finder Statistics</h3>

        <div class="row text-center mb-4">
            <div class="col"> Earnings <strong>${stats.earnings}</strong></div>
        </div>

        <div class="row">
            <div class="col-md-4">
                <div id="users_bands"></div>
            </div>
            <div class="col-md-4">
                <div id="bands_city"></div>
            </div>
            <div class="col-md-4">
                <div id="events_chart"></div>
            </div>
        </div>
    </div>
    `;

    google.charts.load("current", { packages: ["corechart"] });
    google.charts.setOnLoadCallback(() => {
        drawBandsPerCity(stats.bandsPerCity);
        drawEventsChart(stats.publicEvents, stats.privateEvents);
        drawUsersBandsChart(stats.users, stats.bands);
    });
}

function drawBandsPerCity(my_data) {
    const data = new google.visualization.DataTable();
    data.addColumn("string", "Πόλη");
    data.addColumn("number", "Μπάντες");

    my_data.forEach(row => {
        data.addRow([row.city, row.total]);
    });

    const chart = new google.visualization.ColumnChart(
        document.getElementById("bands_city")
    );

    chart.draw(data, {
        title: "Μπάντες ανα πόλη",
        legend: { position: "none" }
    });
}

function drawEventsChart(public_events, private_events) {
    const data = google.visualization.arrayToDataTable([
        ["Type", "Count"],
        ["Δημόσια Events", public_events],
        ["Ιδιωτικά Events", private_events]
    ]);

    const chart = new google.visualization.PieChart( document.getElementById("events_chart") );

    chart.draw(data, {
        title: "Events"
    });
}

function drawUsersBandsChart(users, bands) {
    const data = google.visualization.arrayToDataTable([
        ["Type", "Count"],
        ["Δημόσια Events", users],
        ["Ιδιωτικά Events", bands]
    ]);

    const chart = new google.visualization.PieChart( document.getElementById("users_bands") );

    chart.draw(data, {
        title: "Χρήστες και Μπάντες"
    });
}

function loadUsers() {
    console.log("Trying to load in users");
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            const usersR = JSON.parse(xhr.responseText);

            const users = usersR.filter(u=> u.username !== "admin");

            console.log("Number of users", users.length);

            const html = `
            <div class="container py-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h3 class="mb-0">Users: ${users.length}</h3>
            </div>

            <div class="table-responsive">
                <table class="table table-striped align-middle">
                <thead>
                    <tr>
                    <th>Username</th>
                    <th>Firstname</th>
                    <th>Lastname</th>
                    <th>City</th>
                    <th class="text-end">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(u => `
                    <tr>
                        <td>${u.username ?? ""}</td>
                        <td>${u.firstname ?? ""}</td>
                        <td>${u.lastname ?? ""}</td>
                        <td>${u.city ?? ""}</td>
                        <td class="text-end">
                        <button class="btn btn-sm btn-danger"
                            data-delete-user="${u.username}">
                            Delete
                        </button>
                        </td>
                    </tr>
                    `).join("")}
                </tbody>
                </table>
            </div>

            <div id="adminUsersMsg" class="mt-3"></div>
            </div>
            `;

            document.getElementById("corresponding-section").innerHTML = html;
            document.getElementById("corresponding-section").addEventListener("click", deleteOnClick);
        }
        else {
            console.log("loadUsers: // Failed to load users");
        }
    };
    xhr.open("GET", "/users");
    xhr.send();
}

function onReviewsClick(e) {
    const btn = e.target.closest("[data-review-id][data-review-action]");
    if (!btn) return;

    const id = btn.getAttribute("data-review-id");
    const status = btn.getAttribute("data-review-action");

    if (!id || !status) return;

    updateReviewStatus(id, status);
}

function updateReviewStatus(id, new_status) {
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            console.log("updateReviewStatus: // Succesfully updated review.")
            loadPendingReviews();   // only showing pending reviews.
        } else {
            console.log("updateReviewStatus: // Failed to update review");
        }
    };

    xhr.open("PUT", `/admin/reviews/${encodeURIComponent(id)}/status`);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ status: new_status }));
}

function deleteOnClick(e) {
    const btn = e.target.closest("[data-delete-user]");

    if (!btn) return;

    const username = btn.getAttribute("data-delete-user");

    if (!username) return;

    deleteUser(username);
}

function deleteUser(username) {
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        const res = document.getElementById("adminUsersMsg");

        if (xhr.readyState === 4 && xhr.status === 200) {
            if (res) 
                res.innerHTML = `<div class="alert alert-success">Deleted ${username}</div>`;
            loadUsers();
        } else {
            if (res) 
                res.innerHTML = `<div class="alert alert-danger">Delete failed: ${xhr.responseText}</div>`;
            console.log("Delete failed:", xhr.status, xhr.responseText);
        }
    };

    xhr.open("DELETE", `/admin/users/${encodeURIComponent(username)}`);
    xhr.send();
}

// Guest Navlinks
function setupGuestNavbarLinks() {
  document.querySelectorAll("[guest-action]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const action = link.getAttribute("guest-action");

      switch (action) {
        case "home":
            loadHome();
            break;
        case "bands":
            loadBands();
            break;
        case "events":
            loadPublicEvents();
            break;
        case "events-map":
            loadPublicEventsMap();
            break;
        case "ai-search":
          // FIXME: aggelos
          break;
        default:
          console.log("Unknown guest action:", action);
      }
    });
  });
}

function loadHome() {
    const section = document.getElementById("corresponding-section");

    section.innerHTML = `
        <div class="container py-4 text-center">
            <h3 class="mb-3">Καλωσόρισες στο BandFinder!</h3>
            <p class="fs-5 text-muted">
                Ξεκίνα κάνοντας εγγραφή ή σύνδεση για να δείς τις υπόλοιπες λειτουργίες.
            </p>
        </div>
    `;
}

function loadBands() {
    const section = document.getElementById("corresponding-section");

    section.innerHTML = `
        <div class="container py-4">
            <h3 class="mb-3">Βρες την Μπάντα για 'σένα!</h3>

            <form id="bandSearchForm" class="row g-3 mb-4">
                <div class="col-md-4">
                    <label class="form-label">Είδος μουσικής</label>
                    <input class="form-control" name="genre">
                </div>

                <div class="col-md-4">
                    <label class="form-label">Ημερομηνία ίδρυσης</label>
                    <input class="form-control" name="year" type="number">
                </div>

                <div class="col-md-4">
                    <label class="form-label">Πόλη</label>
                    <input class="form-control" name="city">
                </div>

                <div class="col-12">
                    <button class="btn btn-brand" type="submit">Αναζήτηση</button>
                </div>
            </form>

            <div id="results"></div>
        </div>
    `;

    document.getElementById("bandSearchForm").onsubmit = function (e) {
        e.preventDefault();
        getBands(this);
    };

    getBands(document.getElementById("bandSearchForm"));
}

function renderBandCard(item) {
  const b = item.band;

  const img = b.photo ? b.photo : "images/bf_logo.png";

  const r = item.reviews || {};
  const ratingText =
    (r.avgRating === null || r.avgRating === undefined)
      ? "No reviews yet"
      : `${Number(r.avgRating).toFixed(2)} / 5 (${r.count || 0})`;

  const upcoming = item.upcomingPublicEvents || [];
  const past = item.pastPublicEvents || [];
  const priv = item.privateBookings || [];
  const latest = (r.latest || []);

  const upcomingHtml = upcoming.length
    ? upcoming.map(ev => `<li>${new Date(ev.event_datetime).toLocaleString()} • ${ev.event_city || ""}</li>`).join("")
    : `<li>None</li>`;

  const pastHtml = past.length
    ? past.map(ev => `<li>${new Date(ev.event_datetime).toLocaleString()} • ${ev.event_city || ""}</li>`).join("")
    : `<li>None</li>`;

  const privateHtml = priv.length
    ? priv.map(pe => `<li>Private • ${new Date(pe.event_datetime).toLocaleDateString()}</li>`).join("")
    : `<li>None</li>`;

  const reviewsHtml = latest.length
    ? latest.map(rv => `<li>${rv.rating}/5 • ${rv.review || ""}</li>`).join("")
    : `<li>No reviews</li>`;

  return `
    <div class="card mb-4 overflow-hidden">
      <div style="height:260px; background:url('${img}') center/cover no-repeat;"></div>
      <div class="card-body">
        <h4 class="mb-1">${b.band_name}</h4>
        <div class="text-muted">${b.music_genres} · Founded ${b.foundedYear} · ${b.band_city}</div>
        <div class="mt-2"><b>Rating:</b> ${ratingText}</div>

        <div class="mt-3">
          <b>Band description</b>
          <div>${b.band_description || ""}</div>
        </div>

        <div class="row mt-3 g-3">
          <div class="col-md-4"><b>Will play (public)</b><ul>${upcomingHtml}</ul></div>
          <div class="col-md-4"><b>Has played (public)</b><ul>${pastHtml}</ul></div>
          <div class="col-md-4"><b>Private bookings</b><ul>${privateHtml}</ul></div>
        </div>

        <div class="mt-3"><b>Reviews</b><ul>${reviewsHtml}</ul></div>
      </div>
    </div>
  `;
}

function getBands(form) {
  const genre = form.genre.value.trim();
  const year = form.year.value.trim();
  const city = form.city.value.trim();

  const params = new URLSearchParams();
  if (genre) params.append("genre", genre);
  if (year) params.append("year", year);
  if (city) params.append("city", city);

  var xhr = new XMLHttpRequest();

  xhr.onload = function () {
    const res = document.getElementById("results");
    if (!res) return;

    if (xhr.status !== 200) {
      console.log("Bands search failed:", xhr.responseText);
      res.innerHTML = `<div class="alert alert-danger">Bands search failed.</div>`;
      return;
    }

    const items = JSON.parse(xhr.responseText);
    if (!items.length) {
      res.innerHTML = `<div class="alert alert-info">No bands found.</div>`;
      return;
    }

    res.innerHTML = items.map(renderBandCard).join("");
  };

  xhr.open("GET", `/bands/search-with-profile?${params.toString()}`, true);
  xhr.send();
}

function loadPublicEvents() {
    const section = document.getElementById("corresponding-section");

    section.innerHTML = `
        <div class="container py-4">
        <h3 class="mb-3">Βρες public events!</h3>

        <form id="publicEventsForm" class="row g-3 mb-4">
        
            <div class="col-md-4">
                <label class="form-label">Πόλη</label>
                <input class="form-control" name="city">
            </div>
        
            <div class="col-md-4">
                <label class="form-label">Είδος Μουσικής</label>
                <input class="form-control" name="genre">
            </div>
            <div class="col-md-4">
                <label class="form-label">Ημερομηνία</label>
                <input type="date" class="form-control" name="date">
            </div>
        
            <div class="col-12">
                <button class="btn btn-brand" type="submit">Αναζήτηση</button>
            </div>
        </form>

        <div id="results"></div>
        </div>
    `;

    document.getElementById("publicEventsForm").onsubmit = function (e) {
        e.preventDefault();
        getPublicEvents(this);
    };

    getPublicEvents(document.getElementById("publicEventsForm"));
}

function getPublicEvents(form) {
    const date = form.date.value;
    const city = form.city.value.trim();
    const genre = form.genre.value.trim();

    const params = new URLSearchParams();
    params.append("date", date);
    params.append("city", city);
    params.append("genre", genre);

    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        const res = document.getElementById("results");

        if (xhr.readyState === 4 && xhr.status === 200) {
        const events = JSON.parse(xhr.responseText);

        if (events.length === 0) {
            res.innerHTML = `<div class="alert alert-info">No upcoming public events found.</div>`;
            return;
        }

        res.innerHTML = `
            <div class="table-responsive">
            <table class="table table-striped align-middle">
                <thead>
                    <tr>
                        <th>Μπάντα</th>
                        <th>Είδος μουσικής</th>
                        <th>Τύπος</th>
                        <th>Ημερομηνία</th>
                        <th>Πόλη</th>
                        <th>Τιμή</th>
                    </tr>
                </thead>
                <tbody>
                ${events.map(ev => `
                    <tr>
                    <td>${ev.band_name}</td>
                    <td>${ev.music_genres}</td>
                    <td>${ev.event_type}</td>
                    <td>${new Date(ev.event_datetime).toLocaleString()}</td>
                    <td>${ev.event_city}</td>
                    <td>${ev.participants_price}</td>
                    </tr>
                `).join("")}
                </tbody>
            </table>
            </div>
        `;
        } else {
            console.log("Events search failed");
        }
    };

    xhr.open("GET", `/public-events/search?${params.toString()}`);
    xhr.send();
}

function loadPublicEventsMap() {
  const section = document.getElementById("corresponding-section");

  section.innerHTML = `
    <div class="container py-4">
      <h3 class="mb-3">Public Events on Map</h3>
      <div id="Map" style="height:600px; width:100%"></div>
      <div id="mapStatus" class="mt-3 small"></div>
    </div>
  `;

  initPublicEventsOSMMap();
}

function setPosition(lat, lon) {
  const fromProjection = new OpenLayers.Projection("EPSG:4326");
  const toProjection = new OpenLayers.Projection("EPSG:900913");
  return new OpenLayers.LonLat(lon, lat).transform(fromProjection, toProjection);
}

function handler(map, position, message) {
  const popup = new OpenLayers.Popup.FramedCloud(
    "Popup", position, null, message, null, true
  );
  map.addPopup(popup);
}

async function initPublicEventsOSMMap() {
  const status = document.getElementById("mapStatus");

  // Init map
  const map = new OpenLayers.Map("Map");
  const mapnik = new OpenLayers.Layer.OSM();
  map.addLayer(mapnik);

  const markers = new OpenLayers.Layer.Markers("Markers");
  map.addLayer(markers);

  // Default center 
  const defaultCenter = setPosition(37.9838, 23.7275);
  map.setCenter(defaultCenter, 6);

  // Getting events
  const params = new URLSearchParams({ date: "", city: "", genre: "" });
  const res = await fetch(`/public-events/search?${params.toString()}`);
  const events = await res.json();

  status.innerHTML = `Loaded ${events.length} public events. Geocoding...`;

  // Adding markers
  let firstPos = null;
  let added = 0;

  for (const ev of events) {
    const name = ev.event_name || ev.name || "Event";
    const city = ev.event_city || ev.city || "";
    const addressLine = ev.event_address || ev.address || "";
    const date = ev.event_date || ev.date || "";

    const address = `${addressLine} ${city} Greece`.trim();

    // Skipping if we don't even have city or address
    if (!addressLine && !city) continue;

    const geo = await geocodeAddressRapid(address);
    if (!geo || !Number.isFinite(geo.lat) || !Number.isFinite(geo.lon)) continue;

    const position = setPosition(geo.lat, geo.lon);
    if (!firstPos) firstPos = position;

    const marker = new OpenLayers.Marker(position);
    markers.addMarker(marker);

    const popupHtml = `
      <strong>${name}</strong><br>
      ${city}<br>
      ${date}<br>
      <small>${geo.display_name || ""}</small>
    `;

    marker.events.register("mousedown", marker, function () {
      handler(map, position, popupHtml);
    });

    added++;
  }

  if (firstPos) map.setCenter(firstPos, 11);

  status.innerHTML = `Markers for events added: ${added}`;
}

function geocodeAddressRapid(address) {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.withCredentials = true;

    xhr.addEventListener("readystatechange", function () {
      if (this.readyState === this.DONE) {
        try {
          const obj = JSON.parse(this.responseText);
          if (Array.isArray(obj) && obj.length > 0) {
            resolve({
              lat: parseFloat(obj[0].lat),
              lon: parseFloat(obj[0].lon),
              display_name: obj[0].display_name
            });
            return;
          }
        } catch (e) {}
        resolve(null);
      }
    });

    xhr.open(
      "GET",
      "https://forward-reverse-geocoding.p.rapidapi.com/v1/search?q=" +
        encodeURIComponent(address) +
        "&accept-language=en&polygon_threshold=0.0"
    );

    xhr.setRequestHeader("x-rapidapi-host", "forward-reverse-geocoding.p.rapidapi.com");
    xhr.setRequestHeader("x-rapidapi-key", "a733e335aamsh707f1f99d6b6911p18b10fjsn49e00bf13e30");

    xhr.send(null);
  });
}

// Band Navlinks
function setupBandNavbarLinks() {
    document.querySelectorAll("[band-action]").forEach((link) => {
        link.addEventListener("click", (e) => {
        e.preventDefault();
        const action = link.getAttribute("band-action");

        switch (action) {
            case "view-profile":
                loadBandProfilePage();
                break;
            case "submit-public-event":
                loadPublicEventForm();
                break;
            case "manage-events":
                loadBandManageEvents();
                break;
            case "band-messages":
                loadBandPrivateEventChat();
                break;
            default:
                console.log("Unknown band action:", action);
        }
        });
    });
}

function loadBandProfilePage() {
  const section = document.getElementById("corresponding-section");
  if (!section) return;

  section.innerHTML = `
    <div class="container">
      <div class="row g-4">
        <div class="col-12 col-lg-6">
          <div id="band-edit-box">Loading form...</div>
        </div>

        <div class="col-12 col-lg-6">
          <div id="band-profile-box">Loading profile...</div>
        </div>
      </div>
    </div>
  `;

  loadBandEditFormInto("band-edit-box");
  renderLoggedBandProfileInto("band-profile-box");
}

function loadBandEditFormInto(containerId) {
  const box = document.getElementById(containerId);
  if (!box) return;

  var xhttp = new XMLHttpRequest();
  xhttp.onreadystatechange = function () {
    if (this.readyState == 4 && this.status == 200) {
      box.innerHTML = this.responseText;
    }
  };
  xhttp.open("GET", "forms/bandEditForm.html", true);
  xhttp.send();
}

function renderLoggedBandProfileInto(containerId) {
  const box = document.getElementById(containerId);
  if (!box) return;

  if (!logged_username) {
    box.innerHTML = `<div class="alert alert-warning">Not logged in.</div>`;
    return;
  }
  const params = new URLSearchParams();
  params.append("username", logged_username);

  var xhr = new XMLHttpRequest();
  xhr.onload = function () {
    if (xhr.status !== 200) {
      console.log(xhr.responseText);
      box.innerHTML = `<div class="alert alert-danger">Failed to load band profile.</div>`;
      return;
    }

    const items = JSON.parse(xhr.responseText);
    if (!items || !items.length) {
      box.innerHTML = `<div class="alert alert-info">Band profile not found.</div>`;
      return;
    }

    const item = items[0];
    box.innerHTML = renderBandCard(item);
  };

  xhr.open("GET", `/bands/search-with-profile?${params.toString()}`, true);
  xhr.send();
}

function loadBandManageEvents() {
  const section = document.getElementById("corresponding-section");

  section.innerHTML = `
    <div class="container py-4">
      <h3 class="mb-3">Pending Private Events</h3>
      <div id="band-pending-events">Loading...</div>
    </div>
  `;

  const xhr = new XMLHttpRequest();
  xhr.open("GET", "/band/pending-private-events", true);

  xhr.onload = function () {
    const box = document.getElementById("band-pending-events");

    if (xhr.status !== 200) {
      box.innerHTML = "<div class='alert alert-danger'>Failed to load events.</div>";
      console.log(xhr.responseText);
      return;
    }

    const data = JSON.parse(xhr.responseText);
    renderBandPendingEvents(data.events || []);
  };

  xhr.send();
}

function renderBandPendingEvents(events) {
  const box = document.getElementById("band-pending-events");

  if (!events.length) {
    box.innerHTML = "<div class='alert alert-info'>No pending private events.</div>";
    return;
  }

  box.innerHTML = events.map(ev => {
    const dt = new Date(ev.event_datetime).toLocaleString();

    return `
      <div class="card mb-3">
        <div class="card-body">
          <h5 class="mb-2">${ev.event_type} • ${dt}</h5>
          <div class="text-muted mb-2">${ev.event_city} • ${ev.event_address}</div>
          <div><b>User:</b> ${ev.user_username}</div>
          <div><b>Price:</b> ${ev.price}€</div>
          <div class="mt-2">${ev.event_description || ""}</div>

          <div class="mt-3">
            <label class="form-label">Reason</label>
            <input class="form-control" id="reason-${ev.private_event_id}" placeholder="Write reason..." />
          </div>

          <div class="mt-3 d-flex gap-2">
            <button class="btn btn-success"
              onclick="bandDecideEvent(${ev.private_event_id}, 'accept')">
              Accept
            </button>

            <button class="btn btn-danger"
              onclick="bandDecideEvent(${ev.private_event_id}, 'reject')">
              Reject
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function bandDecideEvent(privateEventId, decision) {
  const reasonEl = document.getElementById(`reason-${privateEventId}`);
  const reason = reasonEl ? reasonEl.value.trim() : "";

  if (!reason) {
    alert("Reason is required.");
    return;
  }

  const xhr = new XMLHttpRequest();
  xhr.open("PUT", `/band/private-events/${privateEventId}/decision`, true);
  xhr.setRequestHeader("Content-Type", "application/json");

  xhr.onload = function () {
    if (xhr.status === 200) {
      alert("Saved!");
      loadBandManageEvents();
    } else {
      console.log(xhr.responseText);
      alert("Failed to save decision");
    }
  };

  xhr.send(JSON.stringify({ decision, reason }));
}


function loadPublicEventForm() {
    const section = document.getElementById("corresponding-section");

    section.innerHTML = `
        <div class="container py-4">
            <h3 class="mb-3">Καταχώρηση ενος Public Event</h3>
            <form id="publicEventForm" class="row g-3">
                <div class="col-md-4">
                    <label class="form-label">Είδος Event</label>
                    <input class="form-control" name="event_type" required>
                </div>

                <div class="col-md-4">
                    <label class="form-label">Ημερομηνία</label>
                    <input type="datetime-local" class="form-control" name="event_datetime" required>
                </div>

                <div class="col-md-4">
                    <label class="form-label">Τιμή</label>
                    <input type="number" class="form-control" name="participants_price" min="0" step="0.01" required>
                </div>

                <div class="col-md-6">
                    <label class="form-label">Πόλη</label>
                    <input class="form-control" name="event_city" required>
                </div>

                <div class="col-md-6">
                    <label class="form-label">Διεύθυνση</label>
                    <input class="form-control" name="event_address" required>
                </div>

                <div class="col-12">
                    <label class="form-label">Περιγραφή</label>
                    <textarea class="form-control" name="event_description" rows="4" required></textarea>
                </div>

                <div class="col-12">
                    <button class="btn btn-brand" type="submit">Καταχώρηση Event</button>
                </div>
            </form>
        </div>
    `;

    document.getElementById("publicEventForm").onsubmit = function (e) {
        e.preventDefault();
        submitPublicEvent(this);
    };
}

function submitPublicEvent(form) {
    const pl_data = {
        event_type: form.event_type.value.trim(),
        event_datetime: form.event_datetime.value,
        participants_price: form.participants_price.value,
        event_city: form.event_city.value.trim(),
        event_address: form.event_address.value.trim(),
        event_description: form.event_description.value.trim()
    };

    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 201) {
            console.log("Public event created");
            form.reset();
        } else {
            console.log("Failed to create public event");
        }
    };

    xhr.open("POST", "/band/public-events");
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify(pl_data));
}

// FIXME: PRIVATE EVENTS CHAT BAND
let chatPollTimer = null;

function stopChatPolling() {
  if (chatPollTimer) {
    clearInterval(chatPollTimer);
    chatPollTimer = null;
  }
}

function formatDT(dtStr) {
  try {
    return new Date(dtStr).toLocaleString();
  } catch {
    return dtStr;
  }
}

function loadBandPrivateEventChat() {
    stopChatPolling();

    const section = document.getElementById("corresponding-section");
    section.innerHTML = `
        <div class="container py-4">
        <h3 class="mb-3">Event messages (to-be-done)</h3>
        <div id="band-chat-events">Loading...</div>
        <div class="text-muted mt-2 small">Only events with status <b>to-be-done</b> appear here.</div>
        </div>
    `;

    const xhr = new XMLHttpRequest();
    xhr.open("GET", "/band/to-be-done-private-events", true);
    xhr.onload = function () {
        const box = document.getElementById("band-chat-events");
        if (xhr.status !== 200) {
        box.innerHTML = `<div class="alert alert-danger">Failed to load events.</div>`;
        console.log(xhr.responseText);
        return;
        }

        const data = JSON.parse(xhr.responseText);
        renderChatEventListForBand(data.events || []);
    };
    xhr.send();
}

function renderChatEventListForBand(events) {
    const box = document.getElementById("band-chat-events");

    if (!events.length) {
        box.innerHTML = `<div class="alert alert-info">No to-be-done private events.</div>`;
        return;
    }

    box.innerHTML = `
        <div class="list-group">
        ${events.map(ev => `
            <a href="#" class="list-group-item list-group-item-action"
            onclick="openPrivateEventChatAsBand(${ev.private_event_id}); return false;">
            <div class="d-flex justify-content-between">
                <div>
                <b>${ev.event_type}</b> with user <b>${ev.user_username}</b>
                <div class="text-muted small">${formatDT(ev.event_datetime)} • ${ev.event_city || ""} ${ev.event_address || ""}</div>
                </div>
                <span class="badge bg-success align-self-start">${ev.status}</span>
            </div>
            </a>
        `).join("")}
        </div>
    `;
}

function openPrivateEventChatAsBand(privateEventId) {
  stopChatPolling();

  const section = document.getElementById("corresponding-section");
  section.innerHTML = renderChatShellHTML(privateEventId);

  document.getElementById("chat-back-btn").addEventListener("click", () => {
    stopChatPolling();
    loadBandPrivateEventChat();
  });

  const role = "band";
  const username = logged_username;

  loadChatMessages(privateEventId, "chat-messages", role, username);
  chatPollTimer = setInterval(() => {
    loadChatMessages(privateEventId, "chat-messages", role, username);
  }, 3000);

  document.getElementById("chat-form").onsubmit = function (e) {
    e.preventDefault();
    sendChatMessage(privateEventId, "chat-input", role, username, () => {
      loadChatMessages(privateEventId, "chat-messages", role, username);
    });
  };
}

function renderChatShellHTML(privateEventId) {
  return `
    <div class="container py-4">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <button id="chat-back-btn" class="btn btn-outline-secondary btn-sm">
          Back to events
        </button>
        <div class="text-muted small">Private event #${privateEventId}</div>
      </div>

      <div class="card">
        <div class="card-body">
          <div id="chat-messages" style="height: 360px; overflow:auto; border:1px solid #eee; border-radius:8px; padding:10px;">
            Loading chat...
          </div>

          <form id="chat-form" class="mt-3 d-flex gap-2">
            <input id="chat-input" class="form-control" placeholder="Type a message..." />
            <button class="btn btn-brand" type="submit">Send</button>
          </form>
        </div>
      </div>
    </div>
  `;
}

function loadChatMessages(privateEventId, containerId, role, username) {
  const xhr = new XMLHttpRequest();
  xhr.open(
    "GET",
    `/private-events/${privateEventId}/messages?role=${encodeURIComponent(role)}&username=${encodeURIComponent(username)}`,
    true
  );

  xhr.onload = function () {
    const box = document.getElementById(containerId);
    if (!box) return;

    if (xhr.status !== 200) {
      box.innerHTML = `<div class="alert alert-danger">Failed to load messages.</div>`;
      console.log(xhr.responseText);
      stopChatPolling();
      return;
    }

    const data = JSON.parse(xhr.responseText);
    const msgs = data.messages || [];

    box.innerHTML = msgs.map(m => `
      <div class="mb-2">
        <div class="small text-muted">${m.sender} → ${m.recipient} • ${formatDT(m.date_time)}</div>
        <div>${String(m.message || "")}</div>
      </div>
    `).join("") || `<div class="text-muted">No messages yet.</div>`;

    box.scrollTop = box.scrollHeight;
  };

  xhr.send();
}

function sendChatMessage(privateEventId, inputId, role, username, onDone) {
  const input = document.getElementById(inputId);
  if (!input) return;

  const text = String(input.value || "").trim();
  if (!text) return;

  const xhr = new XMLHttpRequest();
  xhr.open("POST", `/private-events/${privateEventId}/messages`, true);
  xhr.setRequestHeader("Content-Type", "application/json");

  xhr.onload = function () {
    if (xhr.status !== 201) {
      console.log(xhr.responseText);
      return alert("Failed to send message");
    }
    input.value = "";
    if (typeof onDone === "function") onDone();
  };

  xhr.send(JSON.stringify({ message: text, role, username }));
}


// User Navlinks
function setupUserNavbarLinks() {
    document.querySelectorAll("[user-action]").forEach((link) => {
        link.addEventListener("click", (e) => {
        e.preventDefault();
        const action = link.getAttribute("user-action");

        switch (action) {
            case "edit-credentials":
                loadEditCredentials();
                break;
            case "view-bands":
                loadBands();
                break;
            case "view-events":
                loadPublicEvents();
                break;
            case "view-events-by-distance":
                loadPublicEventsByDistance();
                break;
            case "view-events-on-map":
                loadPublicEventsMap();
                break;
            case "ask-for-event":
                loadAskForEvent();
                break;
            case "my-private-events":
                loadMyPrivateEvents();
                break;
            case "manage-private-event":
                loadUserPrivateEventChat();
                break;
            case "leave-review":
                loadLeaveReviews();
                break;
            default:
            console.log("Unknown user action:", action);
        }
        });
    });
}

function loadEditCredentials() {
  const section = document.getElementById("corresponding-section");
  if (!section) return;

  var xhttp = new XMLHttpRequest();
  xhttp.onreadystatechange = function () {
    if (this.readyState == 4 && this.status == 200) {
      section.innerHTML = this.responseText;
    }
  };
  xhttp.open("GET", "forms/userEditForm.html", true);
  xhttp.send();
}

function loadAskForEvent() {
    const section = document.getElementById("corresponding-section");

    section.innerHTML = `
        <div class="container py-4">
        <h3 class="mb-3">Ask for a Private Event</h3>

        <div class="row g-3 align-items-end">
            <div class="col-md-4">
            <label class="form-label">Choose date</label>
            <input type="date" class="form-control" id="ask-date" required>
            </div>

            <div class="col-md-3">
            <button class="btn btn-brand w-100" onclick="searchAvailableBands()">Search bands</button>
            </div>
        </div>

        <hr class="my-4"/>

        <div id="bands-results"></div>
        </div>
    `;
}

function searchAvailableBands() {
  const date = document.getElementById("ask-date").value;
  if (!date) return alert("Pick a date first");

  const xhr = new XMLHttpRequest();
  xhr.open("GET", `/user/available-bands?date=${encodeURIComponent(date)}`, true);

  xhr.onload = function () {
    if (xhr.status !== 200) {
      console.log(xhr.responseText);
      return alert("Failed to load bands");
    }

    const data = JSON.parse(xhr.responseText);
    renderAvailableBands(data.date, data.bands);
  };

  xhr.send();
}

function renderAvailableBands(date, bands) {
  const container = document.getElementById("bands-results");

  if (!bands || bands.length === 0) {
    container.innerHTML = `<p>No available bands on ${date}.</p>`;
    return;
  }

  container.innerHTML = bands.map(item => {
    const b = item.band;
    const r = item.reviews;

    const ratingText = r.avgRating == null ? "No reviews yet" : `${r.avgRating.toFixed(2)} / 5 (${r.count})`;

    const eventsHtml = (item.upcomingPublicEvents || []).map(ev => `
      <li>${new Date(ev.event_datetime).toLocaleString()} - ${ev.event_city} (${ev.participants_price}€)</li>
    `).join("");

    const latestReviewsHtml = (r.latest || []).map(rv => `
      <li>${rv.rating}/5 - ${rv.review}</li>
    `).join("");

    return `
      <div class="card mb-3">
        <div class="card-body">
          <div class="d-flex gap-3">
            <img src="${b.photo || ''}" alt="" style="width:90px;height:90px;object-fit:cover;border-radius:8px;">
            <div class="flex-grow-1">
              <h5 class="mb-1">${b.band_name}</h5>
              <div class="text-muted">${b.music_genres} • ${b.band_city} • Members: ${b.members_number}</div>
              <div class="mt-2"><b>Rating:</b> ${ratingText}</div>
            </div>
          </div>

          <div class="mt-3">
            <b>Description:</b>
            <div>${b.band_description}</div>
          </div>

          <div class="mt-3">
            <b>Upcoming public events:</b>
            <ul>${eventsHtml || "<li>None</li>"}</ul>
          </div>

          <div class="mt-3">
            <b>Latest reviews:</b>
            <ul>${latestReviewsHtml || "<li>None</li>"}</ul>
          </div>

          <div class="mt-3 d-flex gap-2 flex-wrap">
            <button class="btn btn-sm btn-brand" onclick="requestPrivateEvent(${b.band_id}, 'baptism', '${date}')">Baptism (700€)</button>
            <button class="btn btn-sm btn-brand" onclick="requestPrivateEvent(${b.band_id}, 'wedding', '${date}')">Wedding (1000€)</button>
            <button class="btn btn-sm btn-brand" onclick="requestPrivateEvent(${b.band_id}, 'party', '${date}')">Party (500€)</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function requestPrivateEvent(bandId, type, date) {
  // TODO: city/address/description inputs later
  const payload = {
    band_id: bandId,
    event_type: type,
    date: date,
    event_city: "Heraklion",
    event_address: "Unknown",
    event_description: "Requested private event"
  };

  const xhr = new XMLHttpRequest();
  xhr.open("POST", "/user/request-private-event", true);
  xhr.setRequestHeader("Content-Type", "application/json");

  xhr.onload = function () {
    const res = JSON.parse(xhr.responseText || "{}");
    if (xhr.status === 201) {
      alert(res.message || "Requested!");
      searchAvailableBands();
    } else {
      alert(res.error || "Request failed");
    }
  };

  xhr.send(JSON.stringify(payload));
}

// FIXME: VIEW-EVENTS
function loadPublicEventsByDistance() {
    const section = document.getElementById("corresponding-section");
    section.innerHTML = `
        <div class="container py-4">
        <h3 class="mb-3">Public Events (Ταξινομημένα απο το πιο κοντινό!)</h3>
        <div id="events-list">Loading...</div>
        </div>
    `;

    const xhr = new XMLHttpRequest();
    xhr.open("GET", "/user/public-events-by-distance", true);

    xhr.onload = function () {
        if (xhr.status !== 200) {
        console.log(xhr.responseText);
        document.getElementById("events-list").innerHTML = "<p>Failed to load events.</p>";
            return;
        }
        const data = JSON.parse(xhr.responseText);
        renderPublicEvents(data.events || []);
    };

    xhr.send();
}

function renderPublicEvents(events) {
    const box = document.getElementById("events-list");
    if (!events.length) {
        box.innerHTML = "<p>No public events found (or missing coordinates).</p>";
        return;
    }

    box.innerHTML = events.map(ev => {
        const km = (ev.distance_m / 1000).toFixed(2);
        const dt = new Date(ev.event_datetime).toLocaleString();

        return `
        <div class="card mb-3">
            <div class="card-body">
            <h5 class="mb-1">${ev.event_type} • ${km} km</h5>
            <div class="text-muted">${dt} • ${ev.event_city} • ${ev.event_address}</div>
            <div class="mt-2">${ev.event_description || ""}</div>
            <div class="mt-2"><b>Ticket:</b> ${ev.participants_price}€</div>
            </div>
        </div>
        `;
    }).join("");
}

// FIXME: VIEW-PRIVATE-EVENTS

function loadMyPrivateEvents() {
    const section = document.getElementById("corresponding-section");

    section.innerHTML = `
        <div class="container py-4">
        <h3 class="mb-3">Τα Private Events μου</h3>
        <div id="my-private-events-list">Loading...</div>
        </div>
    `;

    const xhr = new XMLHttpRequest();
    xhr.open("GET", "/user/my-private-events", true);

    xhr.onload = function () {
        if (xhr.status !== 200) {
        console.log(xhr.responseText);
        document.getElementById("my-private-events-list").innerHTML =
            "<p>Failed to load your events.</p>";
        return;
        }

        const data = JSON.parse(xhr.responseText);
        renderMyPrivateEvents(data.events || []);
    };

    xhr.send();
}

function renderMyPrivateEvents(events) {
    const box = document.getElementById("my-private-events-list");

    if (!events.length) {
        box.innerHTML = "<p>Δεν υπάρχουν private events.</p>";
        return;
    }

    box.innerHTML = events.map(ev => {
        const dt = ev.event_datetime ? new Date(ev.event_datetime).toLocaleString() : "";
        const status = ev.status || "unknown";
        const decision = ev.band_decision || "pending";

        return `
        <div class="card mb-3">
            <div class="card-body">
            <div class="d-flex gap-3">
                <img src="${ev.band_photo || ''}" alt=""
                style="width:90px;height:90px;object-fit:cover;border-radius:8px;">
                <div class="flex-grow-1">
                <h5 class="mb-1">${ev.band_name || "Band"}</h5>
                <div class="text-muted">${ev.music_genres || ""} • ${ev.band_city || ""}</div>
                <div class="mt-2">
                    <b>Type:</b> ${ev.event_type || "-"}<br>
                    <b>Date:</b> ${dt}<br>
                    <b>City:</b> ${ev.event_city || "-"}<br>
                    <b>Address:</b> ${ev.event_address || "-"}<br>
                    <b>Price:</b> ${ev.price ?? "-"}€<br>
                    <b>Status:</b> ${status}<br>
                    <b>Band decision:</b> ${decision}
                </div>
                </div>
            </div>

            <div class="mt-3">
                <b>Description:</b>
                <div>${ev.event_description || "-"}</div>
            </div>
            </div>
        </div>
        `;
    }).join("");
}

// FIXME: LEAVE-REVIEWS
function loadLeaveReviews() {
  const section = document.getElementById("corresponding-section");

  section.innerHTML = `
    <div class="container py-4">
      <h3 class="mb-3">Άφησε κριτική για μπάντα</h3>

      <form onsubmit="return submitReview(this)">
        <div class="mb-3">
          <label class="form-label">Band name</label>
          <input class="form-control" name="band_name" list="bands-list" required placeholder="Start typing...">
          <datalist id="bands-list"></datalist>
          <small class="text-muted">Διάλεξε από τη λίστα ή γράψε το όνομα.</small>
        </div>

        <div class="mb-3">
          <label class="form-label">Rating (1-5)</label>
          <select class="form-select" name="rating" required>
            <option value="5">5</option>
            <option value="4">4</option>
            <option value="3">3</option>
            <option value="2">2</option>
            <option value="1">1</option>
          </select>
        </div>

        <div class="mb-3">
          <label class="form-label">Review</label>
          <textarea class="form-control" name="review" rows="4" required></textarea>
        </div>

        <button class="btn btn-brand">Υποβολή</button>
      </form>

      <div id="review-msg" class="mt-3"></div>
    </div>
  `;

  // FIXME:
  loadBandNamesForDatalist();
}

function loadBandNamesForDatalist() {
  const xhr = new XMLHttpRequest();
  xhr.open("GET", "/bands/search", true);

  xhr.onload = function () {
    if (xhr.status !== 200) return;

    const bands = JSON.parse(xhr.responseText) || [];
    const dl = document.getElementById("bands-list");
    if (!dl) return;

    dl.innerHTML = bands
      .map(b => `<option value="${b.band_name}"></option>`)
      .join("");
  };

  xhr.send();
}

function submitReview(form) {
  const payload = {
    band_name: form.band_name.value.trim(),
    rating: parseInt(form.rating.value, 10),
    review: form.review.value.trim()
  };

  const msg = document.getElementById("review-msg");
  msg.innerHTML = "";

  const xhr = new XMLHttpRequest();
  xhr.open("POST", "/review", true);
  xhr.setRequestHeader("Content-Type", "application/json");

  xhr.onload = function () {
    let res = {};
    try { res = JSON.parse(xhr.responseText); } catch (e) {}

    if (xhr.status === 201) {
      msg.innerHTML = `<div class="alert alert-success">${res.message || "Submitted!"}</div>`;
      form.review.value = "";
      form.rating.value = "5";
    } else {
      msg.innerHTML = `<div class="alert alert-danger">${res.error || "Failed to submit review."}</div>`;
    }
  };

  xhr.send(JSON.stringify(payload));
  return false;
}

function loadUserPrivateEventChat() {
    stopChatPolling();

    const section = document.getElementById("corresponding-section");
    section.innerHTML = `
        <div class="container py-4">
        <h3 class="mb-3">Event messages (to-be-done)</h3>
        <div id="user-chat-events">Loading...</div>
        <div class="text-muted mt-2 small">Only events with status <b>to-be-done</b> appear here.</div>
        </div>
    `;

    const xhr = new XMLHttpRequest();
    xhr.open("GET", "/user/to-be-done-private-events", true);
    xhr.onload = function () {
        const box = document.getElementById("user-chat-events");
        if (xhr.status !== 200) {
        box.innerHTML = `<div class="alert alert-danger">Failed to load events.</div>`;
        console.log(xhr.responseText);
        return;
        }

        const data = JSON.parse(xhr.responseText);
        renderChatEventListForUser(data.events || []);
    };
    xhr.send();
}

function renderChatEventListForUser(events) {
    const box = document.getElementById("user-chat-events");

    if (!events.length) {
        box.innerHTML = `<div class="alert alert-info">No to-be-done private events.</div>`;
        return;
    }

    box.innerHTML = `
        <div class="list-group">
        ${events.map(ev => `
            <a href="#" class="list-group-item list-group-item-action"
            onclick="openPrivateEventChatAsUser(${ev.private_event_id}); return false;">
            <div class="d-flex justify-content-between">
                <div>
                <b>${ev.event_type}</b> with <b>${ev.band_name}</b>
                <div class="text-muted small">${formatDT(ev.event_datetime)} • ${ev.event_city || ""} ${ev.event_address || ""}</div>
                </div>
                <span class="badge bg-success align-self-start">${ev.status}</span>
            </div>
            </a>
        `).join("")}
        </div>
    `;
}

function openPrivateEventChatAsUser(privateEventId) {
  stopChatPolling();

  const section = document.getElementById("corresponding-section");
  section.innerHTML = renderChatShellHTML(privateEventId);

  document.getElementById("chat-back-btn").addEventListener("click", () => {
    stopChatPolling();
    loadUserPrivateEventChat();
  });

  const role = "user";
  const username = logged_username;

  loadChatMessages(privateEventId, "chat-messages", role, username);
  chatPollTimer = setInterval(() => {
    loadChatMessages(privateEventId, "chat-messages", role, username);
  }, 3000);

  document.getElementById("chat-form").onsubmit = function (e) {
    e.preventDefault();
    sendChatMessage(privateEventId, "chat-input", role, username, () => {
      loadChatMessages(privateEventId, "chat-messages", role, username);
    });
  };
}