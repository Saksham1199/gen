import { getServerSession } from 'next-auth/next';
import authOptions from '../auth';

// Wrapper for Next.js API handlers to require admin session
export function requireApiAdmin(handler) {
  return async function (req, res) {
    const session = await getServerSession(req, res, authOptions);
    if (!session?.user?.isAdmin) return res.status(401).json({ error: 'Unauthorized' });
    return handler(req, res);
  };
}

// Helper for getServerSideProps to redirect non-admins to login
export async function requirePageAdminRedirect(ctx) {
  const session = await getServerSession(ctx.req, ctx.res, authOptions);
  if (!session?.user?.isAdmin) {
    return {
      redirect: { destination: '/admin/login', permanent: false }
    };
  }
  return { props: {} };
}
