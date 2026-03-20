import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    // Get kill word leaderboard
    const killLeaderboard = db.prepare(`
      SELECT 
        u.id as user_id,
        u.name,
        u.emoji,
        COALESCE(SUM(kp.points), 0) as total_points
      FROM users u
      LEFT JOIN kill_word_points kp ON u.id = kp.assassin_id
      WHERE u.is_online = 1
      GROUP BY u.id, u.name, u.emoji
      ORDER BY total_points DESC
    `).all();

    // Get stacker high scores
    const stackerLeaderboard = db.prepare(`
      SELECT 
        u.id as user_id,
        u.name,
        u.emoji,
        MAX(ss.score) as high_score
      FROM users u
      JOIN stacker_scores ss ON u.id = ss.user_id
      WHERE u.is_online = 1
      GROUP BY u.id, u.name, u.emoji
      ORDER BY high_score DESC
      LIMIT 10
    `).all();

    // Get online users
    const onlineUsers = db.prepare(`
      SELECT id, name, emoji, last_active
      FROM users
      WHERE is_online = 1
      ORDER BY last_active DESC
    `).all();

    // Get recent kills
    const recentKills = db.prepare(`
      SELECT 
        kp.*,
        a.name as assassin_name,
        a.emoji as assassin_emoji,
        t.name as target_name,
        t.emoji as target_emoji
      FROM kill_word_points kp
      JOIN users a ON kp.assassin_id = a.id
      JOIN users t ON kp.target_id = t.id
      ORDER BY kp.timestamp DESC
      LIMIT 5
    `).all();

    return NextResponse.json({
      killLeaderboard,
      stackerLeaderboard,
      onlineUsers,
      recentKills
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    return NextResponse.json({ error: 'Failed to get leaderboard' }, { status: 500 });
  }
}