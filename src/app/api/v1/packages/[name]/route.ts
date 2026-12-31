import { getPackageDetail } from '@/lib/packages';
import { handleApiError } from '@/lib/errors';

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
