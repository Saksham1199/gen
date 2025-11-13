import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import authOptions from '../../../lib/auth';

const prisma = new PrismaClient();

export default async function handler(req, res) {
  const session = await getServerSession(req, res, authOptions);
  if (!session?.user?.isAdmin) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const calls = await prisma.call.findMany({ include: { payment: true }, orderBy: { createdAt: 'desc' } });
    return res.status(200).json({ calls });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || err });
  }
}
