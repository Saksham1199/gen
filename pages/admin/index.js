import { useEffect, useState } from 'react';
import { getServerSession } from 'next-auth/next';
import authOptions from '../../lib/auth';

export default function Admin() {
  const [calls, setCalls] = useState([]);
  useEffect(() => {
    fetch('/api/admin/calls').then(r => {
      if (r.status === 401) throw new Error('Unauthorized - please login');
      return r.json();
    }).then(j => setCalls(j.calls || [])).catch(err => {
      console.error('admin fetch error', err);
    });
  }, []);
  return (
    <div style={{ padding: 24 }}>
      <h1>Admin Dashboard</h1>
  <p>Sign in at <a href="/admin/login">/admin/login</a> to access the dashboard.</p>
      <p>Call logs:</p>
      <ul>
        {calls.map(c => (
          <li key={c.id}>
            <strong>{c.id}</strong> — {c.transcript ? c.transcript.slice(0,120) : 'no transcript'} — {c.answer ? c.answer.slice(0,120) : 'no answer'}
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function getServerSideProps(context) {
  const session = await getServerSession(context.req, context.res, authOptions);
  if (!session?.user?.isAdmin) {
    return {
      redirect: {
        destination: '/admin/login',
        permanent: false,
      },
    };
  }
  return { props: {} };
}
