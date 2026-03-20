import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

const KILL_WORDS = [
  'bathroom', 'water', 'tired', 'music', 'snack', 'phone', 
  'literally', 'vibes', 'aesthetic', 'sus', 'bet', 'vibe',
  'chill', 'hungry', 'thirsty', 'dance', 'song', 'drink',
  'party', 'fun', 'cool', 'nice', 'wow', 'okay',
  'whatever', 'sure', 'maybe', 'definitely', 'probably'
];

function getRandomWord(): string {
  return KILL_WORDS[Math.floor(Math.random() * KILL_WORDS.length)];
}

function getRandomTarget(assassinId: number, onlineUsers: any[]): number | null {
  const available = onlineUsers.filter(u => u.id !== assassinId);
  if (available.length === 0) return null;
  return available[Math.floor(Math.random() * available.length)].id;
}

export async function GET(request: NextRequest) {
  try {
    const fingerprint = request.nextUrl.searchParams.get('fingerprint');
    
    if (!fingerprint) {
      return NextResponse.json({ error: 'No fingerprint' }, { status: 400 });
    }

    const user = db.prepare('SELECT id FROM users WHERE device_fingerprint = ?').get(fingerprint);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check for existing active assignment
    const existing = db.prepare(`
      SELECT k.*, u.name as target_name, u.emoji as target_emoji
      FROM kill_word_assignments k
      JOIN users u ON k.target_id = u.id
      WHERE k.assassin_id = ? AND k.status = 'active'
    `).get(user.id);

    if (existing) {
      return NextResponse.json({ assignment: existing });
    }

    // Get online users
    const onlineUsers = db.prepare('SELECT id FROM users WHERE is_online = 1').all();
    
    if (onlineUsers.length < 2) {
      return NextResponse.json({ 
        assignment: null, 
        message: 'Waiting for more party guests...' 
      });
    }

    // Create new assignment
    const targetId = getRandomTarget(user.id, onlineUsers);
    if (!targetId) {
      return NextResponse.json({ 
        assignment: null, 
        message: 'No available targets' 
      });
    }

    const word = getRandomWord();
    
    const result = db.prepare(`
      INSERT INTO kill_word_assignments (assassin_id, target_id, word, status)
      VALUES (?, ?, ?, 'active')
    `).run(user.id, targetId, word);

    const assignment = db.prepare(`
      SELECT k.*, u.name as target_name, u.emoji as target_emoji
      FROM kill_word_assignments k
      JOIN users u ON k.target_id = u.id
      WHERE k.id = ?
    `).get(result.lastInsertRowid);

    return NextResponse.json({ assignment });
  } catch (error) {
    console.error('Get assignment error:', error);
    return NextResponse.json({ error: 'Failed to get assignment' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { fingerprint, assignmentId, targetLeft } = await request.json();
    
    if (!fingerprint) {
      return NextResponse.json({ error: 'No fingerprint' }, { status: 400 });
    }

    const user = db.prepare('SELECT id FROM users WHERE device_fingerprint = ?').get(fingerprint);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get the assignment
    const assignment = db.prepare('SELECT * FROM kill_word_assignments WHERE id = ? AND assassin_id = ?')
      .get(assignmentId, user.id);
    
    if (!assignment || assignment.status !== 'active') {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
    }

    // Mark current assignment as completed or expired
    const newStatus = targetLeft ? 'expired' : 'completed';
    db.prepare('UPDATE kill_word_assignments SET status = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(newStatus, assignmentId);

    // If completed (not target left), add points
    if (!targetLeft) {
      db.prepare('INSERT INTO kill_word_points (assassin_id, target_id, word, points) VALUES (?, ?, ?, 1)')
        .run(user.id, assignment.target_id, assignment.word);
    }

    // Create new assignment
    const onlineUsers = db.prepare('SELECT id FROM users WHERE is_online = 1').all();
    const targetId = getRandomTarget(user.id, onlineUsers);
    
    if (!targetId) {
      return NextResponse.json({ 
        success: true, 
        newAssignment: null,
        message: 'No more targets available' 
      });
    }

    // Get recent assignments to avoid repeats
    const recentTargets = db.prepare(`
      SELECT target_id FROM kill_word_assignments 
      WHERE assassin_id = ? AND created_at > datetime('now', '-10 minutes')
      ORDER BY created_at DESC LIMIT 3
    `).all(user.id).map((r: any) => r.target_id);

    // Try to find a target not recently assigned
    let finalTargetId = targetId;
    if (recentTargets.includes(targetId) && onlineUsers.length > 2) {
      const otherTargets = onlineUsers.filter(u => 
        u.id !== user.id && !recentTargets.includes(u.id)
      );
      if (otherTargets.length > 0) {
        finalTargetId = otherTargets[0].id;
      }
    }

    const word = getRandomWord();
    
    const result = db.prepare(`
      INSERT INTO kill_word_assignments (assassin_id, target_id, word, status)
      VALUES (?, ?, ?, 'active')
    `).run(user.id, finalTargetId, word);

    const newAssignment = db.prepare(`
      SELECT k.*, u.name as target_name, u.emoji as target_emoji
      FROM kill_word_assignments k
      JOIN users u ON k.target_id = u.id
      WHERE k.id = ?
    `).get(result.lastInsertRowid);

    return NextResponse.json({ 
      success: true, 
      newAssignment,
      points: targetLeft ? 0 : 1 
    });
  } catch (error) {
    console.error('Complete assignment error:', error);
    return NextResponse.json({ error: 'Failed to complete' }, { status: 500 });
  }
}