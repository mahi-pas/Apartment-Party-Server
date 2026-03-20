import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { fingerprint, online } = await request.json();

    if (!fingerprint) {
      return NextResponse.json({ error: 'No fingerprint' }, { status: 400 });
    }

    db.prepare('UPDATE users SET is_online = ?, last_active = CURRENT_TIMESTAMP WHERE device_fingerprint = ?')
      .run(online ? 1 : 0, fingerprint);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update status error:', error);
    return NextResponse.json({ error: 'Failed to update status' }, { status: 500 });
  }
}