import { getUserProfile } from '@/lib/packages';
import { handleApiError } from '@/lib/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await context.params;
    const result = await getUserProfile(username);
    return Response.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
