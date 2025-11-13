const fetch = global.fetch || require('node-fetch');

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_API_KEY) {
  console.warn('OPENAI_API_KEY not set — embeddings and generation will fail until set');
}

async function createEmbedding(text) {
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      input: text,
      model: 'text-embedding-3-small'
    })
  });
  const j = await res.json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.data[0].embedding;
}

async function generateAnswer(prompt, system = 'You are a helpful legal assistant. Keep answers short and simple.') {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt }
      ],
      max_tokens: 500
    })
  });
  const j = await res.json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.choices?.[0]?.message?.content ?? '';
}

module.exports = { createEmbedding, generateAnswer };
