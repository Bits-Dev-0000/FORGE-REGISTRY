import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { prisma } from './prisma';

function baseUsername(name: string, email: string) {
  const source = (email.split('@')[0] || name || 'user')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
  let value = source.replace(/[^a-z0-9_-]+/g, '-').replace(/^[^a-z0-9]+/, '').replace(/-+$/g, '');
  value = value.slice(0, 26);
  if (!value) value = 'user';
  return value;
}

async function generateUniqueUsername(name: string, email: string) {
  const base = baseUsername(name, email);
  let candidate = base;
  let counter = 1;
  while (await prisma.user.findUnique({ where: { username: candidate }, select: { id: true } })) {
    counter += 1;
    const suffix = counter < 100 ? `-${counter}` : `-${Math.floor(Math.random() * 100000)}`;
    candidate = `${base.slice(0, 32 - suffix.length)}${suffix}`;
  }
  return candidate;
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    },
  },
  user: {
    additionalFields: {
      username: {
        type: 'string',
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const username = await generateUniqueUsername(user.name || '', user.email || '');
          return { data: { ...user, username } };
        },
      },
    },
  },
  plugins: [nextCookies()],
});
