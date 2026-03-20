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

    // Check if this user is the current player
    const state = db.prepare('SELECT * FROM shared_stacker_state WHERE id = 1').get();
    
    if (state && state.current_player_id === user.id) {
      // Release the game
      db.prepare(`
        UPDATE shared_stacker_state 
        SET current_player_id = NULL, 
            current_player_name = NULL, 
            current_player_emoji = NULL,
            last_updated = CURRENT_TIMESTAMP
        WHERE id = 1
      `).run();
      
      return NextResponse.json({ success: true, message: 'Game released' });
    }

    return NextResponse.json({ success: false, message: 'Not current player' });
  } catch (error) {
    console.error('Release game error:', error);
    return NextResponse.json({ error: 'Failed to release game' }, { status: 500 });
  }
}