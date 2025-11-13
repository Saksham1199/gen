// Project now uses Qdrant for vector storage. Re-export the Qdrant-backed implementation
// so any existing imports of `./lib/vectorStore` continue to work.
module.exports = require('./vectorStoreQdrant');
