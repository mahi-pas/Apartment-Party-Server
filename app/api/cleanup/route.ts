import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST() {
  try {
    // Mark users as offline if inactive for 5 minutes
    db.exec(`
      UPDATE users 
      SET is_online = 0 
      WHERE is_online = 1 
      AND last_active < datetime('now', '-5 minutes')
    `);

    // Expire old assignments (older than 2 hours)
    db.exec(`
      UPDATE kill_word_assignments 
      SET status = 'expired', completed_at = CURRENT_TIMESTAMP
      WHERE status = 'active' 
      AND created_at < datetime('now', '-2 hours')
    `);

    // Reset stale stacker games (inactive for more than 30 seconds)
    db.exec(`
      UPDATE shared_stacker_state 
      SET current_player_id = NULL, 
          current_player_name = NULL, 
          current_player_emoji = NULL
      WHERE current_player_id IS NOT NULL 
      AND last_updated < datetime('now', '-30 seconds')
    `);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Cleanup error:', error);
    return NextResponse.json({ error: 'Cleanup failed' }, { status: 500 });
  }
}