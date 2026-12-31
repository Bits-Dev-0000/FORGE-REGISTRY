import { getVersionDetail } from '@/lib/packages';
import { handleApiError } from '@/lib/errors';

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
