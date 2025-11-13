const { QdrantClient } = require('@qdrant/js-client-rest');

const QDRANT_URL = process.env.QDRANT_URL || 'http://localhost:6333';
const QDRANT_API_KEY = process.env.QDRANT_API_KEY || undefined;
const COLLECTION = process.env.QDRANT_COLLECTION || 'legalease';

const client = new QdrantClient({ url: QDRANT_URL, apiKey: QDRANT_API_KEY });

async function ensureQdrantHealthy(retries = 3, delay = 2000) {
  const url = process.env.QDRANT_URL || 'http://localhost:6333';
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${url.replace(/\/$/, '')}/healthz`);
      if (res && res.ok) return true;
    } catch (err) {
      console.warn(`Qdrant not ready (attempt ${i + 1}/${retries}): ${err.message || err}`);
    }
    // wait
    await new Promise(r => setTimeout(r, delay));
  }
  console.error('Qdrant unavailable after retries');
  throw new Error('Qdrant not reachable');
}

async function similaritySearchEmbedding(queryEmbedding, k = 3) {
  // Ensure health before querying
  await ensureQdrantHealthy();
  try {
    const resp = await client.search({
      collection_name: COLLECTION,
      vector: queryEmbedding,
      limit: k,
      with_payload: true
    });
    // resp is array of points with id, payload, score
    return resp.map(r => ({ id: r.id, score: r.score, text: (r.payload && r.payload.text) || '', filename: r.payload && r.payload.filename }));
  } catch (err) {
    console.error('Qdrant query error:', err);
    throw err;
  }
}

module.exports = { similaritySearchEmbedding, ensureQdrantHealthy, client };
