import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const state = db.prepare('SELECT * FROM shared_stacker_state WHERE id = 1').get();
    return NextResponse.json({ state });
  } catch (error) {
    console.error('Get stacker state error:', error);
    return NextResponse.json({ error: 'Failed to get state' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { fingerprint, action, towerData, level } = await request.json();

    if (!fingerprint) {
      return NextResponse.json({ error: 'No fingerprint' }, { status: 400 });
    }

    const user = db.prepare('SELECT id, name, emoji FROM users WHERE device_fingerprint = ?').get(fingerprint);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (action === 'claim') {
      // Check if someone else is playing
      const currentState = db.prepare('SELECT * FROM shared_stacker_state WHERE id = 1').get();
      
      if (currentState.current_player_id && currentState.current_player_id !== user.id) {
        // Check if current player has been inactive for more than 30 seconds
        const lastUpdated = new Date(currentState.last_updated);
        const now = new Date();
        const diffSeconds = (now.getTime() - lastUpdated.getTime()) / 1000;
        
        if (diffSeconds < 30) {
          return NextResponse.json({ 
            error: 'Someone else is playing', 
            currentPlayer: currentState.current_player_name,
            wait: true 
          }, { status: 403 });
        }
      }

      // Claim the game
      db.prepare(`
        UPDATE shared_stacker_state 
        SET current_player_id = ?, 
            current_player_name = ?, 
            current_player_emoji = ?,
            last_updated = CURRENT_TIMESTAMP
        WHERE id = 1
      `).run(user.id, user.name, user.emoji);

      return NextResponse.json({ 
        success: true, 
        state: db.prepare('SELECT * FROM shared_stacker_state WHERE id = 1').get()
      });
    }

    if (action === 'update') {
      // Only current player can update
      const currentState = db.prepare('SELECT * FROM shared_stacker_state WHERE id = 1').get();
      
      if (currentState.current_player_id !== user.id) {
        return NextResponse.json({ error: 'Not your turn' }, { status: 403 });
      }

      db.prepare(`
        UPDATE shared_stacker_state 
        SET tower_data = ?, 
            current_level = ?,
            last_updated = CURRENT_TIMESTAMP
        WHERE id = 1
      `).run(JSON.stringify(towerData), level);

      return NextResponse.json({ success: true });
    }

    if (action === 'release') {
      // Release the game (game over)
      const currentState = db.prepare('SELECT * FROM shared_stacker_state WHERE id = 1').get();
      
      if (currentState.current_player_id === user.id) {
        // Reset tower for next player
        db.prepare(`
          UPDATE shared_stacker_state 
          SET current_player_id = NULL, 
              current_player_name = NULL, 
              current_player_emoji = NULL,
              tower_data = '[]',
              current_level = 1,
              last_updated = CURRENT_TIMESTAMP
          WHERE id = 1
        `).run();
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Stacker state error:', error);
    return NextResponse.json({ error: 'Failed to update state' }, { status: 500 });
  }
}