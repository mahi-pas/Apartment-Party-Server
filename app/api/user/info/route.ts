import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const fingerprint = request.nextUrl.searchParams.get('fingerprint');

    if (!fingerprint) {
      return NextResponse.json({ error: 'No fingerprint' }, { status: 400 });
    }

    const user = db.prepare('SELECT name, emoji FROM users WHERE device_fingerprint = ?').get(fingerprint);

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Get user info error:', error);
    return NextResponse.json({ error: 'Failed to get user' }, { status: 500 });
  }
}