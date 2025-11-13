const { getAnswer } = require('../../../lib/ai');

export default async function handler(req, res) {
  try {
    const { text, language } = req.body;
    if (!text) return res.status(400).json({ error: 'text required' });

    // ensure Qdrant healthy
    const { ensureQdrantHealthy } = require('../../../lib/vectorStoreQdrant');
    try {
      await ensureQdrantHealthy();
    } catch (e) {
      console.error('Qdrant health check failed:', e);
      return res.status(503).json({ error: 'Vector DB unavailable' });
    }

    const { answer, hits } = await getAnswer(text, language || 'hi');
    return res.status(200).json({ answer, sources: hits.map(h => h.id) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || err });
  }
}
