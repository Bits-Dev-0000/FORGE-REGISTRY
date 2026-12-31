import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api-auth';
import { handleApiError, HttpError } from '@/lib/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(request);
    const { id } = await context.params;
    const result = await prisma.apiToken.updateMany({
      where: { id, userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (result.count === 0) throw new HttpError(404, 'Token not found');
    return new Response(null, { status: 204 });
  } catch (err) {
    return handleApiError(err);
  }
}
