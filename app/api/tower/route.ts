import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    // Get all blocks for the current tower
    const blocks = db.prepare(`
      SELECT block_index, x, y, width, height, user_name, user_emoji, dropped_at
      FROM tower_blocks
      ORDER BY block_index ASC
    `).all();

    // Get current session ID (we'll use the max session or create new one)
    const sessionResult = db.prepare('SELECT MAX(session_id) as max_session FROM stacker_drops').get();
    const currentSession = sessionResult?.max_session || 1;

    return NextResponse.json({ 
      blocks: blocks || [],
      sessionId: currentSession,
      blockCount: blocks?.length || 0
    });
  } catch (error) {
    console.error('Get tower error:', error);
    return NextResponse.json({ error: 'Failed to get tower' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { fingerprint, action, block, reset } = await request.json();

    if (!fingerprint) {
      return NextResponse.json({ error: 'No fingerprint' }, { status: 400 });
    }

    const user = db.prepare('SELECT id, name, emoji FROM users WHERE device_fingerprint = ?').get(fingerprint);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get current session
    const sessionResult = db.prepare('SELECT MAX(session_id) as max_session FROM stacker_drops').get();
    let currentSession = sessionResult?.max_session || 1;

    if (action === 'check') {
      // Get current tower
      const blocks = db.prepare(`
        SELECT block_index, x, y, width, height, user_name, user_emoji, dropped_at
        FROM tower_blocks
        WHERE session_id = ?
        ORDER BY block_index ASC
      `).all(currentSession);

      return NextResponse.json({
        hasDropped: false, // Always allow playing
        blocks: blocks || [],
        sessionId: currentSession,
        canPlay: true // Always allow playing
      });
    }

    if (action === 'drop') {
      try {
        // Add the block to the tower
        if (block) {
          db.prepare(`
            INSERT INTO tower_blocks 
            (block_index, x, y, width, height, user_id, user_name, user_emoji, session_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            block.index,
            block.x,
            block.y,
            block.width,
            block.height,
            user.id,
            user.name,
            user.emoji,
            currentSession
          );
        }

        return NextResponse.json({ success: true, message: 'Block added successfully' });
      } catch (dbError) {
        console.error('Database error on drop:', dbError);
        return NextResponse.json({ 
          success: false, 
          error: 'Database error: ' + (dbError instanceof Error ? dbError.message : 'Unknown error')
        }, { status: 500 });
      }
    }

    if (action === 'reset') {
      // Clear drops for this session (allow everyone to play again)
      db.prepare('DELETE FROM stacker_drops WHERE session_id = ?').run(currentSession);
      
      // Clear blocks for this session
      db.prepare('DELETE FROM tower_blocks WHERE session_id = ?').run(currentSession);

      // Increment session for new tower
      currentSession += 1;

      return NextResponse.json({ 
        success: true, 
        message: 'Tower reset - new session started',
        newSessionId: currentSession
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Tower action error:', error);
    return NextResponse.json({ error: 'Failed to process action' }, { status: 500 });
  }
}