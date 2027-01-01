import { getPackageDetail } from '@/lib/packages';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api-auth';
import { handleApiError, HttpError } from '@/lib/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await context.params;
    const pkg = await getPackageDetail(name);
    return Response.json({ package: pkg });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ name: string }> }) {
  try {
    const user = await requireUser(_request);
    const { name } = await context.params;

    const pkg = await prisma.package.findUnique({
      where: { name },
      include: { owners: { where: { userId: user.id }, select: { userId: true } } },
    });
    if (!pkg) throw new HttpError(404, `Package "${name}" not found`);
    if (pkg.owners.length === 0) {
      throw new HttpError(403, 'Only package owners can delete packages');
    }

    await prisma.package.delete({ where: { id: pkg.id } });
    return Response.json({ ok: true, package: name });
  } catch (err) {
    return handleApiError(err);
  }
}
