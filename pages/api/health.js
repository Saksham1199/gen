import { createEmbedding } from '../../lib/openai';
import { ensureQdrantHealthy } from '../../lib/vectorStoreQdrant';

export default async function handler(req, res) {
  // Check Qdrant
  try {
    await ensureQdrantHealthy();
  } catch (err) {
    return res.status(503).json({ ok: false, error: 'Qdrant not reachable' });
  }

  // Check OpenAI (try a tiny embedding call)
  try {
    await createEmbedding('healthcheck');
  } catch (err) {
    return res.status(503).json({ ok: false, error: 'OpenAI not reachable' });
  }

  return res.status(200).json({ ok: true });
}
