This folder is a placeholder describing the schema changes required to support NextAuth + Admin.

Run the following locally to create and apply a proper migration based on the updated `prisma/schema.prisma`:

```bash
npx prisma migrate dev --name add_nextauth_and_admin
```

This will generate the SQL migration files in a new migration folder and apply the migration to your database.

After migration, seed an admin user:

```bash
ADMIN_EMAIL=admin@example.com ADMIN_SEED_PASSWORD=SomeStrongPass npm run seed:admin
```

Note: The repo contains a seed script `scripts/seed_admin.js` that creates an `Admin` row and a corresponding `AuthUser` record used by NextAuth.
