function setResponse(text) {
  document.getElementById('response').textContent = text;
}

document.getElementById('generateBtn').addEventListener('click', async function () {
  const prompt = document.getElementById('prompt').value.trim();
  if (!prompt) {
    setResponse("Γράψε πρώτα μια ερώτηση.");
    return;
  }

  setResponse("Loading");

  try {
    const res = await fetch('/api/llm/music', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });

    const data = await res.json();
    if (data.text) setResponse(data.text);
    else if (data.error) setResponse("Error: " + data.error);
    else setResponse("Unexpected response format");
  } catch (err) {
    setResponse("Request failed: " + err.message);
  }
});

document.querySelectorAll('button[data-q]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById('prompt').value = btn.getAttribute('data-q');
  });
});
