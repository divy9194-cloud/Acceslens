// Serverless route (Vercel style). The key stays on the server.
// Public deployments should add rate limiting.
export default async function handler(req, res) {
  const { mime, data } = req.body || {};
  const key = process.env.GEMINI_API_KEY;
  if (req.method !== 'POST' || !/^image\/(png|jpeg|webp)$/.test(mime) || !data || data.length > 4e6)
    return res.status(400).json({ error: 'Bad request' });
  if (!key) return res.status(503).json({ error: 'AI not configured' });
  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [
      { inline_data: { mime_type: mime, data } },
      { text: 'Write concise alt text for a student. End with "CONFIDENCE: <0-100>".' }
    ] }] })
  });
  if (!r.ok) return res.status(r.status).json({ error: 'AI request failed' });
  const j = await r.json();
  const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  return text ? res.json({ text }) : res.status(502).json({ error: 'Empty response' });
}
