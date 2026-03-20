import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { fingerprint } = await request.json();

    if (!fingerprint) {
      return NextResponse.json({ error: 'No fingerprint' }, { status: 400 });
    }

    const user = db.prepare('SELECT id FROM users WHERE device_fingerprint = ?').get(fingerprint);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Update last activity timestamp for current player
    const state = db.prepare('SELECT * FROM shared_stacker_state WHERE id = 1').get();
    
    if (state && state.current_player_id === user.id) {
      db.prepare('UPDATE shared_stacker_state SET last_updated = CURRENT_TIMESTAMP WHERE id = 1').run();
      return NextResponse.json({ success: true, message: 'Activity updated' });
    }

    return NextResponse.json({ success: false, message: 'Not current player' });
  } catch (error) {
    console.error('Activity update error:', error);
    return NextResponse.json({ error: 'Failed to update activity' }, { status: 500 });
  }
}