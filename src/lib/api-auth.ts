import { auth } from './auth';
import { prisma } from './prisma';
import { HttpError } from './errors';
import { hashToken, isApiToken } from './tokens';

/**
 * Resolve the current user from an API token (`Authorization: Bearer frg_...`)
 * or from the Better Auth session cookie.
 */
export async function requireUser(request: Request) {
  const header = request.headers.get('authorization') ?? '';
  const [scheme, value] = header.split(' ');

  if (scheme === 'Bearer' && value && isApiToken(value)) {
    const record = await prisma.apiToken.findUnique({
      where: { tokenHash: hashToken(value) },
      include: { user: true },
    });
    if (!record || record.revokedAt) throw new HttpError(401, 'Invalid or revoked API token');
    prisma.apiToken
      .update({ where: { id: record.id }, data: { lastUsedAt: new Date() } })
      .catch(() => {});
    return record.user;
  }

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) throw new HttpError(401, 'Authentication required');

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) throw new HttpError(401, 'Authentication required');
  return user;
}
