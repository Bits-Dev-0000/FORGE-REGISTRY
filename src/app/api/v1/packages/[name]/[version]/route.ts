import { getVersionDetail } from '@/lib/packages';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api-auth';
import { handleApiError, HttpError } from '@/lib/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ name: string; version: string }> },
) {
  try {
    const { name, version } = await context.params;
    const result = await getVersionDetail(name, version);
    return Response.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ name: string; version: string }> },
) {
  try {
    const user = await requireUser(request);
    const { name, version } = await context.params;

    const pkg = await prisma.package.findUnique({
      where: { name },
      include: { owners: { where: { userId: user.id }, select: { userId: true } } },
    });
    if (!pkg) throw new HttpError(404, `Package "${name}" not found`);
    if (pkg.owners.length === 0) {
      throw new HttpError(403, 'Only package owners can delete versions');
    }

    const found = await prisma.packageVersion.findUnique({
      where: { packageId_version: { packageId: pkg.id, version } },
      select: { id: true },
    });
    if (!found) {
      throw new HttpError(404, `Version ${version} of "${name}" not found`);
    }

    await prisma.packageVersion.delete({ where: { id: found.id } });
    return Response.json({ ok: true, package: name, version });
  } catch (err) {
    return handleApiError(err);
  }
}
