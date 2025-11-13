/*
 Seed script: delegates to `scripts/seed_qdrant.js` which reads files under /data/legal_docs,
 generates embeddings via OpenAI, and uploads vectors to Qdrant.

 Usage: node scripts/seed.js
 */
const { spawnSync } = require('child_process');
const path = require('path');

function seed() {
  // Delegate to the Node Qdrant seeder
  try {
    const scriptPath = path.join(process.cwd(), 'scripts', 'seed_qdrant.js');
    const result = spawnSync('node', [scriptPath], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status);
  } catch (err) {
    console.error('Error running Qdrant seeder:', err);
    process.exit(1);
  }
}

seed();
