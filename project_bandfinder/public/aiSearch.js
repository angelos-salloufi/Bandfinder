function el(id) { return document.getElementById(id); }

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderTable(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return "<p>No results.</p>";
  const cols = Object.keys(rows[0]);

  let html = "<table style='width:100%; border-collapse:collapse;'>";
  html += "<thead><tr>";
  cols.forEach(c => html += `<th style="text-align:left; border-bottom:1px solid #ddd; padding:8px;">${escapeHtml(c)}</th>`);
  html += "</tr></thead><tbody>";

  rows.forEach(r => {
    html += "<tr>";
    cols.forEach(c => html += `<td style="border-bottom:1px solid #eee; padding:8px;">${escapeHtml(r[c] ?? "")}</td>`);
    html += "</tr>";
  });

  html += "</tbody></table>";
  return html;
}

el('searchBtn').addEventListener('click', async () => {
  const question = el('question').value.trim();
  if (!question) {
    el('sql').textContent = "";
    el('results').innerHTML = "<p>Write a question first.</p>";
    return;
  }

  el('sql').textContent = "Loading...";
  el('results').innerHTML = "<p>Loading...</p>";

  try {
    const res = await fetch('/api/ai/nl2sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    });

    const data = await res.json();

    if (data.error) {
      el('sql').textContent = data.sql ? data.sql : "";
      el('results').innerHTML = `<p>Error: ${escapeHtml(data.error)}</p>`;
      return;
    }

    el('sql').textContent = data.sql || "";
    el('results').innerHTML = renderTable(data.rows);

  } catch (err) {
    el('sql').textContent = "";
    el('results').innerHTML = `<p>Request failed: ${escapeHtml(err.message)}</p>`;
  }
});

document.querySelectorAll('button[data-q]').forEach(btn => {
  btn.addEventListener('click', () => {
    el('question').value = btn.getAttribute('data-q');
  });
});
