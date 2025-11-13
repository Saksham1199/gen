const { createEmbedding, generateAnswer } = require('./openai.js');
const { similaritySearchEmbedding } = require('./vectorStoreQdrant.js');

async function getAnswer(text, language = 'hi') {
  // create embedding for query
  const queryEmbedding = await createEmbedding(text);

  // retrieve top docs from vector store
  const hits = await similaritySearchEmbedding(queryEmbedding, 3);
  const context = hits.map(h => `Source: ${h.id}\n${h.text.slice(0, 1000)}`).join('\n---\n');

  const prompt = `Use the following legal references to answer the user in a simple, local-language-friendly way. Keep it short and actionable. \n\nContext:\n${context}\n\nQuestion:\n${text}`;

  const answer = await generateAnswer(prompt, 'You are a concise legal assistant for rural users. Simplify language and include practical next steps.');
  return { answer, hits };
}

module.exports = { getAnswer };
