import { findPublicUser, listUserPackages } from '@/lib/packages';
import { handleApiError } from '@/lib/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await context.params;
    const user = await findPublicUser(username);
    return Response.json({ packages: await listUserPackages(user.id) });
  } catch (err) {
    return handleApiError(err);
  }
}
