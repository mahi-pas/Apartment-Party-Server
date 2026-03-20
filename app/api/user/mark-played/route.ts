import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { fingerprint } = await request.json();

    if (!fingerprint) {
      return NextResponse.json({ error: 'No fingerprint' }, { status: 400 });
    }

    db.prepare('UPDATE users SET has_played_stacker = 1 WHERE device_fingerprint = ?').run(fingerprint);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Mark played error:', error);
    return NextResponse.json({ error: 'Failed to mark played' }, { status: 500 });
  }
}