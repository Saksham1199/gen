export default function Home() {
  return (
    <main style={{ padding: 24 }}>
      <h1>LegalEase Voice</h1>
      <p>Twilio voice endpoint: <code>/api/call/start</code></p>
      <p>Admin dashboard: <a href="/admin">/admin</a></p>
      <p>Put your legal docs under <code>/data/legal_docs</code> and run <code>npm run seed</code>.</p>
    </main>
  );
}
