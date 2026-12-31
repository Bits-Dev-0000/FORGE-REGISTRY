import { ZodError } from 'zod';

export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export function jsonError(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export function handleApiError(err: unknown) {
  if (err instanceof HttpError) {
    return Response.json(
      { error: err.message, ...(err.details ? { details: err.details } : {}) },
      { status: err.status },
    );
  }
  if (err instanceof ZodError) {
    return jsonError(400, err.issues[0]?.message || 'Invalid request');
  }
  console.error('[error]', err);
  return jsonError(500, 'Internal server error');
}
