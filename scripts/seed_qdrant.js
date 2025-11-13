/*
 Node seeder for Qdrant. Reads files under data/legal_docs, creates embeddings using lib/openai.createEmbedding,
 and upserts them into a Qdrant collection named 'legalease'.

 Usage:
   node scripts/seed_qdrant.js

 Environment:
   QDRANT_URL (default http://localhost:6333)
   QDRANT_API_KEY (optional)
   OPENAI_API_KEY required for embeddings
*/

const fs = require('fs');
const path = require('path');
const { createEmbedding } = require('../lib/openai');
const { QdrantClient } = require('@qdrant/js-client-rest');

async function seed() {
  const docsDir = path.join(process.cwd(), 'data', 'legal_docs');
  if (!fs.existsSync(docsDir)) {
    console.error('No legal docs directory found at', docsDir);
    process.exit(1);
  }

  const files = fs.readdirSync(docsDir).filter(f => f.endsWith('.md') || f.endsWith('.txt'));
  if (!files.length) {
    console.error('No .md or .txt files found in', docsDir);
    process.exit(1);
  }

  const qdrantUrl = process.env.QDRANT_URL || 'http://localhost:6333';
  const qdrantApiKey = process.env.QDRANT_API_KEY || undefined;
  // ensure Qdrant is reachable before attempting to seed
  try {
    const { ensureQdrantHealthy } = require('../lib/vectorStoreQdrant');
    await ensureQdrantHealthy();
  } catch (err) {
    console.error('Qdrant not reachable:', err?.message || err);
    process.exit(1);
  }

  const client = new QdrantClient({ url: qdrantUrl, apiKey: qdrantApiKey });
  const collectionName = 'legalease';

  console.log('Files to embed:', files);

  // Ensure collection exists — we'll create after getting embedding dimension
  let vectors = [];
  let metas = [];

  for (const file of files) {
    const p = path.join(docsDir, file);
    const text = fs.readFileSync(p, 'utf8');
    console.log('Embedding', file, '...');
    try {
      const embedding = await createEmbedding(text);
      vectors.push(embedding);
      metas.push({ id: file, filename: file, text });
      console.log('Embedded', file);
    } catch (err) {
      console.error('Embedding error for', file, err?.message || err);
    }
  }

  if (!vectors.length) {
    console.error('No embeddings produced. Aborting.');
    process.exit(1);
  }

  const dim = vectors[0].length;
  console.log('Creating collection', collectionName, 'dim', dim);

  try {
    await client.collections.create({
      collection_name: collectionName,
      vectors: { size: dim, distance: 'Cosine' }
    });
  } catch (err) {
    // If collection exists, ignore
    if (!/already exists/i.test(String(err))) {
      console.error('Error creating collection:', err);
      // continue — maybe already exists
    }
  }

  // Prepare points
  const points = vectors.map((vec, i) => ({
    id: metas[i].id,
    vector: vec,
    payload: { filename: metas[i].filename, text: metas[i].text }
  }));

  // Upsert in batches
  const batchSize = 64;
  for (let i = 0; i < points.length; i += batchSize) {
    const batch = points.slice(i, i + batchSize);
    console.log(`Upserting points ${i}..${i + batch.length}`);
    try {
      await client.points.upsert({ collection_name: collectionName, points: batch });
    } catch (err) {
      console.error('Upsert error:', err);
      process.exit(1);
    }
  }

  console.log('Seeding complete. Qdrant collection:', collectionName);
}

seed().catch(err => { console.error(err); process.exit(1); });
