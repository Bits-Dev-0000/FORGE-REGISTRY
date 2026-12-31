import { headers } from 'next/headers';
import { auth } from './auth';
import { prisma } from './prisma';

export async function getCurrentUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;

  return prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, username: true, name: true, email: true, createdAt: true },
  });
}
