import crypto from 'node:crypto';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api-auth';
import { handleApiError, HttpError } from '@/lib/errors';
import { listQuerySchema } from '@/lib/validation';
import { readArchive } from '@/lib/manifest';
import { listPackages, shapeVersion } from '@/lib/packages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const { q, page, limit } = listQuerySchema.parse({
      q: url.searchParams.get('q') ?? undefined,
      page: url.searchParams.get('page') ?? undefined,
      limit: url.searchParams.get('limit') ?? undefined,
    });
    const result = await listPackages({ q: q || undefined, page, limit });
    return Response.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);

    const form = await request.formData().catch(() => null);
    const file = form?.get('archive');
    if (!(file instanceof File)) {
      throw new HttpError(400, 'Archive file is required (multipart field "archive")');
    }

    const maxMb = Math.round(Number(process.env.MAX_UPLOAD_SIZE_MB || 10));
    if (file.size > maxMb * 1024 * 1024) {
      throw new HttpError(413, `Archive exceeds the ${maxMb} MB limit`);
    }
    if (!/\.(tar\.gz|tgz)$/i.test(file.name)) {
      throw new HttpError(400, 'Archive must be a .tar.gz file');
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const { manifest, readme } = await readArchive(bytes);

    const existingPackage = await prisma.package.findUnique({ where: { name: manifest.name } });
    if (existingPackage) {
      const ownership = await prisma.packageOwner.findUnique({
        where: { packageId_userId: { packageId: existingPackage.id, userId: user.id } },
      });
      if (!ownership) throw new HttpError(403, `You do not own package "${manifest.name}"`);

      const existingVersion = await prisma.packageVersion.findUnique({
        where: { packageId_version: { packageId: existingPackage.id, version: manifest.version } },
        select: { id: true },
      });
      if (existingVersion) {
        throw new HttpError(
          409,
          `Version ${manifest.version} of "${manifest.name}" is already published and cannot be overwritten`,
        );
      }
    }

    const checksum = `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`;

    const metadata = {
      description: manifest.description,
      repository: manifest.repository,
      license: manifest.license,
      homepage: manifest.homepage,
    };

    try {
      const createdVersion = await prisma.$transaction(async (tx) => {
        let packageId: string;
        if (existingPackage) {
          packageId = existingPackage.id;
          await tx.package.update({ where: { id: packageId }, data: metadata });
        } else {
          const created = await tx.package.create({
            data: {
              name: manifest.name,
              ...metadata,
              owners: { create: { userId: user.id } },
            },
          });
          packageId = created.id;
        }

        return tx.packageVersion.create({
          data: {
            packageId,
            version: manifest.version,
            checksum,
            size: bytes.length,
            archive: bytes,
            edition: manifest.edition,
            readme,
            ...metadata,
            publishedById: user.id,
            dependencies: {
              create: Object.entries(manifest.dependencies).map(([name, requirement]) => ({
                name,
                requirement,
              })),
            },
          },
          include: { dependencies: true },
        });
      });

      return Response.json({ package: manifest.name, version: shapeVersion(createdVersion) }, { status: 201 });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new HttpError(
          409,
          `Version ${manifest.version} of "${manifest.name}" is already published and cannot be overwritten`,
        );
      }
      throw err;
    }
  } catch (err) {
    return handleApiError(err);
  }
}
