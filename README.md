# LegalEase Voice

LegalEase Voice is a Twilio + OpenAI powered legal Q&A voice and SMS service for rural users without smartphones. This scaffold provides a Next.js frontend + API routes and a simple local vector store seeding script for RAG.

Features:
- Twilio webhook endpoints for calls and SMS
- Speech -> text -> RAG -> GPT-4 answer -> text-to-speech flow
- Qdrant vector store for RAG (seed from /data/legal_docs)
- Prisma schema for users, calls, lawyers, payments
- Admin dashboard placeholder at `/admin`

Quick start

1. Copy environment variables:

   cp .env.example .env
   # Fill in keys (OpenAI, Twilio, DATABASE_URL)

2. Install dependencies:

   npm install

3. Run Prisma migration & generate client:

   npx prisma generate
   npx prisma migrate dev --name init

4. Seed vector store with legal docs (Qdrant)

   # Put markdown files under /data/legal_docs
   # Ensure Qdrant is running (see docker-compose.yml) and OPENAI_API_KEY is set
   npm run seed

To run Qdrant locally you can use the included `docker-compose.yml`. Start it with:

```bash
docker compose up -d
```

Install Node dependency (already included in package.json): `@qdrant/js-client-rest`.

Seed Qdrant with your legal docs (OpenAI API key required):

```bash
OPENAI_API_KEY=sk-xxx npm run seed
```

This creates a Qdrant collection named `legalease` and uploads your documents as vectors. The app queries Qdrant at runtime (default URL http://localhost:6333). Set `QDRANT_URL` / `QDRANT_API_KEY` in your `.env` if necessary.

5. Start dev server:

   npm run dev

Environment notes
- Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH in your .env to enable the NextAuth Credentials provider (bcrypt hash of your admin password).
- Add STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET to enable real payments. If Stripe is not configured, the payments endpoint will return a local stub URL.

Health & readiness
- There is an API at `/api/health` which returns `{ ok: true }` when both Qdrant and OpenAI are reachable. Use this for simple checks.

6. Configure Twilio webhook (Voice) to:

   https://your-dev-host/api/call/start

Notes & next steps
- The seeder uses OpenAI embeddings and stores vectors in Qdrant under the `legalease` collection.
- For production, you may prefer a managed Qdrant instance or another hosted vector DB for scalability.
- Add payment integration for paid lawyer callbacks (e.g., Razorpay/Stripe) and secure admin with NextAuth.

Production & Security
---------------------

Security is important for a service that handles user voice transcripts and payments. Follow these steps before deploying to production:

- Environment secrets: Never commit secrets. Use a secret manager or environment variables in your hosting platform. Required secrets include:
   - OPENAI_API_KEY
   - DATABASE_URL
   - QDRANT_URL (and QDRANT_API_KEY if applicable)
   - NEXTAUTH_SECRET (a long random string)
   - STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET

- Admin credentials: Create an admin user in the database and do not use a client-exposed API key. Use the provided seed script:

Admin credentials
-----------------

Create an admin user via the seed script or an onboarding flow; do not store password hashes in `.env` in production.

```bash
# Example: seed an admin user locally (dev only)
ADMIN_EMAIL=admin@example.com ADMIN_SEED_PASSWORD=SomeStrongPass npm run seed:admin
```

In production, prefer to create admin users via a secure admin console or a one-time onboarding script that writes to the database directly.

Security Notes
--------------

- NEXTAUTH_URL and NEXTAUTH_SECRET: both are required for production. Set `NEXTAUTH_URL` to your canonical app URL and `NEXTAUTH_SECRET` to a long random value.

- Admin creation: Admin users must be created via `npm run seed:admin` (local dev) or via a secure onboarding flow — do NOT store password hashes in `.env` for production.

- Stripe webhooks in development: use the Stripe CLI to forward events to your local server:

```bash
stripe listen --forward-to localhost:3000/api/payments/webhook
```

- Repo secret scanning: a simple scan script is available at `scripts/scan_secrets.sh` (heuristic grep). Run it and review any matches before committing.
 - Repo secret scanning: this project runs detect-secrets in CI on every push and pull request (see `.github/workflows/security-check.yml`). When detect-secrets finds potential secrets a `.secrets.baseline` is produced and uploaded as a workflow artifact for review. You can also run a local scan as a quick check:

All secret scanning is handled automatically via GitHub Actions using detect-secrets. Key points:

- CI: detect-secrets runs automatically on every push and pull request via `.github/workflows/security-check.yml`. If detect-secrets finds potential secrets in CI, a `.secrets.baseline` is produced and uploaded as a workflow artifact (name: `detect-secrets-baseline`) so maintainers can review the findings.

- Local (optional): developers can optionally run detect-secrets locally before pushing:

```bash
pip install detect-secrets
detect-secrets scan > .secrets.baseline
detect-secrets audit .secrets.baseline
```

The previous lightweight grep-based helper (`scripts/scan_secrets.sh`) has been removed in favor of detect-secrets in CI.

Reviewing Secret Scan Artifacts
-------------------------------

If the CI detect-secrets job fails because potential secrets were found, the workflow uploads the `.secrets.baseline` file as an artifact named `detect-secrets-baseline`. Maintainers can download and review this baseline to triage findings.

How to download the artifact:

- From the GitHub web UI: open the failed workflow run, expand the job, and click on the `Artifacts` section to download `detect-secrets-baseline`.
- From the CLI (GitHub CLI installed):

```bash
# list runs for the current branch (example)
gh run list --branch your-branch-name
# download the artifact from a specific run (replace RUN_ID and ARTIFACT_ID)
gh run download RUN_ID --name detect-secrets-baseline
```

How to audit locally:

```bash
pip install detect-secrets
detect-secrets audit .secrets.baseline
```

Resolve or approve findings:

- If an item is an actual secret, rotate/remove it and push a fix.
- If the finding is a false positive, maintainers may approve it in the detect-secrets baseline (via `detect-secrets audit`) and re-run CI. Make sure any approved baseline entries are intentional and documented.

Maintainers should resolve or explicitly approve safe findings before re-running CI.

Developer Setup
---------------

To enable local enforcement of secret scanning with detect-secrets, install and enable the pre-commit hook once per developer machine:

```bash
# Install pre-commit (Python/pip required)
pip install pre-commit

# Install the hooks configured in .pre-commit-config.yaml
pre-commit install

# Optionally run the hooks against all files immediately
pre-commit run --all-files
```

Notes:
- The repository includes a `.pre-commit-config.yaml` that runs the official `detect-secrets` hook (pinned to v1.4.0). The hook will block commits if secrets are detected.
- Pre-commit will install any required hook dependencies automatically; you don't need to pip-install `detect-secrets` separately for everyday usage, but it can be useful for manual scans.


Developer commands
------------------

Generate a bcrypt hash from the command line (you can use either `bcrypt` or `bcryptjs`):

```bash
# using native bcrypt (if installed)
node -e "console.log(require('bcrypt').hashSync('yourpassword', 10))"

# or using bcryptjs (already included in this project)
node -e "console.log(require('bcryptjs').hashSync('yourpassword', 10))"
```

Stripe CLI (local webhook forwarding):

```bash
stripe listen --forward-to localhost:3000/api/payments/webhook
```

- Cookies & sessions: In production set secure cookies, proper domain, and SameSite attributes via `NEXTAUTH_URL` and NextAuth configuration.

- Stripe webhooks: When testing locally, use the Stripe CLI to forward events and obtain the webhook secret:

```bash
stripe listen --forward-to localhost:3000/api/payments/webhook
```

- CI & checks: Add CI that runs `npx prisma migrate deploy`, `npm run build`, and a simple HTTP health check against `/api/health`.

Operational notes
-----------------

- Seed the Qdrant vectors before accepting traffic: `npm run seed` (requires OPENAI_API_KEY and Qdrant reachable).
- Use the `/api/health` endpoint for load balancer / uptime checks (returns 200 only if Qdrant and OpenAI reachable).
- For scaling, use a hosted Postgres and hosted Qdrant (or vector DB-as-a-service).

If you'd like, I can also add a sample GitHub Actions workflow that runs migrations, builds, and calls `/api/health` after deployment.

License: MIT


FAISS removal
--------------

FAISS has been fully removed from this repository. Qdrant is the only supported vector database now.
Legacy FAISS helper scripts and shims were deleted; if you still see any FAISS artifacts locally, run the included helper script to remove and commit them:

```bash
bash scripts/git_init_and_commit.sh
# or on Windows PowerShell
powershell -File .\scripts\git_init_and_commit.ps1
```
