import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const fingerprint = request.nextUrl.searchParams.get('fingerprint');

    if (!fingerprint) {
      return NextResponse.json({ exists: false });
    }

    const user = db.prepare('SELECT * FROM users WHERE device_fingerprint = ?').get(fingerprint);

    if (user) {
      // Update last active
      db.prepare('UPDATE users SET last_active = CURRENT_TIMESTAMP, is_online = 1 WHERE id = ?').run(user.id);
      
      return NextResponse.json({
        exists: true,
        hasPlayedStacker: user.has_played_stacker,
        userId: user.id
      });
    }

    return NextResponse.json({ exists: false });
  } catch (error) {
    console.error('Check user error:', error);
    return NextResponse.json({ exists: false });
  }
}