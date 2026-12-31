import { prisma } from '@/lib/prisma';
import { handleApiError, HttpError } from '@/lib/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ name: string; version: string }> },
) {
  try {
    const { name, version } = await context.params;
    const pkg = await prisma.package.findUnique({
      where: { name },
      select: {
        name: true,
        versions: {
          where: { version },
          take: 1,
          select: { id: true, version: true, archive: true, checksum: true },
        },
      },
    });
    const found = pkg?.versions[0];
    if (!pkg || !found) {
      throw new HttpError(404, `Version ${version} of "${name}" not found`);
    }

    await prisma.$transaction([
      prisma.packageVersion.update({
        where: { id: found.id },
        data: { downloads: { increment: 1 } },
      }),
      prisma.download.create({ data: { versionId: found.id } }),
    ]);

    const body = new Uint8Array(found.archive);
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/gzip',
        'Content-Length': String(body.byteLength),
        'Content-Disposition': `attachment; filename="${pkg.name}-${found.version}.tar.gz"`,
        'X-Checksum-Sha256': found.checksum.replace(/^sha256:/, ''),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
