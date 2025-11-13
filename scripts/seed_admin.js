#!/usr/bin/env node
/*
Seed an Admin user into the database.
Reads ADMIN_EMAIL and ADMIN_SEED_PASSWORD from environment.
Usage:
  ADMIN_EMAIL=admin@example.com ADMIN_SEED_PASSWORD=changeme node scripts/seed_admin.js
*/

const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_SEED_PASSWORD;
  if (!email || !password) {
    console.error('Please set ADMIN_EMAIL and ADMIN_SEED_PASSWORD environment variables');
    process.exit(1);
  }

  const hash = bcrypt.hashSync(password, 12);
  try {
    const existing = await prisma.admin.findUnique({ where: { email } });
    if (existing) {
      console.log('Admin already exists, updating password hash.');
      await prisma.admin.update({ where: { email }, data: { passwordHash: hash } });
    } else {
      await prisma.admin.create({ data: { email, passwordHash: hash, name: 'Administrator' } });
      console.log('Admin created:', email);
    }
    // Ensure NextAuth User exists (AuthUser in Prisma schema)
    await prisma.authUser.upsert({
      where: { email },
      update: { name: 'Administrator' },
      create: { email, name: 'Administrator' }
    });
    process.exit(0);
  } catch (err) {
    console.error('Error seeding admin:', err);
    process.exit(1);
  }
}

seed();
