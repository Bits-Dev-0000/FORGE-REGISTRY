import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api-auth';
import { handleApiError, HttpError } from '@/lib/errors';
import { shapeVersion } from '@/lib/packages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ name: string; version: string }> }) {
  try {
    const user = await requireUser(request);
    const { name, version } = await context.params;

    const pkg = await prisma.package.findUnique({
      where: { name },
      include: { owners: { where: { userId: user.id }, select: { userId: true } } },
    });
    if (!pkg) throw new HttpError(404, `Package "${name}" not found`);
    if (pkg.owners.length === 0) {
      throw new HttpError(403, 'Only package owners can yank versions');
    }

    const found = await prisma.packageVersion.findUnique({
      where: { packageId_version: { packageId: pkg.id, version } },
      include: { dependencies: true },
    });
    if (!found) {
      throw new HttpError(404, `Version ${version} of "${name}" not found`);
    }

    const updated = found.yanked
      ? found
      : await prisma.packageVersion.update({
          where: { id: found.id },
          data: { yanked: true },
          include: { dependencies: true },
        });

    return Response.json({ package: pkg.name, version: shapeVersion(updated) });
  } catch (err) {
    return handleApiError(err);
  }
}
