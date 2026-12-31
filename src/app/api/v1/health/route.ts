import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: 'ok', service: 'forge-registry' });
  } catch {
    return Response.json({ status: 'error', error: 'Database unavailable' }, { status: 503 });
  }
}
