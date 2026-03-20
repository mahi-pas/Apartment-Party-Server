import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const users = db.prepare(`
      SELECT id, name, emoji, device_fingerprint, is_online, has_played_stacker, created_at
      FROM users
      ORDER BY created_at DESC
    `).all();

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json({ error: 'Failed to get users' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { userId, name } = await request.json();

    if (!userId || !name) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, userId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    // Delete related records first (foreign key constraints)
    db.prepare('DELETE FROM stacker_scores WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM kill_word_points WHERE assassin_id = ? OR target_id = ?').run(userId, userId);
    db.prepare('DELETE FROM kill_word_assignments WHERE assassin_id = ? OR target_id = ?').run(userId, userId);
    
    // Clear shared_stacker_state if this user is current player
    db.prepare(`
      UPDATE shared_stacker_state 
      SET current_player_id = NULL, 
          current_player_name = NULL, 
          current_player_emoji = NULL 
      WHERE current_player_id = ?
    `).run(userId);
    
    // Delete user
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}