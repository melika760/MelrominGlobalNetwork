import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { error: 'Payments are temporarily unavailable.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
