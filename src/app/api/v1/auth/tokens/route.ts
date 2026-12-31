import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api-auth';
import { handleApiError } from '@/lib/errors';
import { createTokenSchema } from '@/lib/validation';
import { generateApiToken } from '@/lib/tokens';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const tokens = await prisma.apiToken.findMany({
      where: { userId: user.id, revokedAt: null },
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, createdAt: true, lastUsedAt: true },
    });
    return Response.json({ tokens });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const body = await request.json().catch(() => null);
    const data = createTokenSchema.parse(body);
    const { token, tokenHash } = generateApiToken();

    const record = await prisma.apiToken.create({
      data: { name: data.name, tokenHash, userId: user.id },
      select: { id: true, name: true, createdAt: true, lastUsedAt: true },
    });

    // The plaintext token is only ever returned here.
    return Response.json({ token, apiToken: record }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
