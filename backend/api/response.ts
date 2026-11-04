import { NextResponse } from 'next/server';

export function apiSuccess<T>(data: T, status: number = 200) {
  return NextResponse.json(data, { status });
}

export function apiError(message: string, status: number = 400, details?: any) {
  return NextResponse.json(
    {
      error: message,
      ...(details ? { details } : {}),
    },
    { status }
  );
}

export function handleApiError(error: unknown) {
  console.error('[API Error]:', error);
  if (error && typeof error === 'object' && 'statusCode' in error) {
    const err = error as { message: string; statusCode: number };
    return apiError(err.message, err.statusCode);
  }
  if (error instanceof Error) {
    return apiError(error.message, 500);
  }
  return apiError('An unexpected server error occurred.', 500);
}
