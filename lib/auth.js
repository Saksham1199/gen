import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@next-auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const authOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'text' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials) return null;
        const { email, password } = credentials;
        // Validate against Admin table
        const admin = await prisma.admin.findUnique({ where: { email } });
        if (!admin) throw new Error('No admin found');
        const ok = await bcrypt.compare(password, admin.passwordHash);
        if (!ok) throw new Error('Invalid credentials');

        // Ensure a NextAuth User exists for session storage
        const user = await prisma.authUser.upsert({
          where: { email: admin.email },
          update: { name: admin.name || admin.email },
          create: { email: admin.email, name: admin.name || admin.email }
        });

        return { id: user.id, email: user.email, name: user.name };
      }
    })
  ],
  session: { strategy: 'database' },
  callbacks: {
    async session({ session }) {
      if (session?.user?.email) {
        const admin = await prisma.admin.findUnique({ where: { email: session.user.email } });
        session.user.isAdmin = !!admin;
      }
      return session;
    }
  },
  secret: process.env.NEXTAUTH_SECRET || 'dev-secret'
};

export default authOptions;
