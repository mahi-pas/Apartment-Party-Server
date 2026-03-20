import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { name, emoji, fingerprint } = await request.json();

    if (!name || !fingerprint) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check if user already exists
    const existingUser = db.prepare('SELECT * FROM users WHERE device_fingerprint = ?').get(fingerprint);
    
    if (existingUser) {
      // Update online status and name/emoji
      db.prepare(`
        UPDATE users 
        SET name = ?, emoji = ?, is_online = 1, last_active = CURRENT_TIMESTAMP 
        WHERE device_fingerprint = ?
      `).run(name, emoji || '🎉', fingerprint);
      
      return NextResponse.json({ 
        success: true, 
        userId: existingUser.id,
        hasPlayedStacker: existingUser.has_played_stacker 
      });
    }

    // Create new user
    const result = db.prepare(`
      INSERT INTO users (device_fingerprint, name, emoji, is_online, has_played_stacker)
      VALUES (?, ?, ?, 1, 0)
    `).run(fingerprint, name, emoji || '🎉');

    return NextResponse.json({ 
      success: true, 
      userId: result.lastInsertRowid,
      hasPlayedStacker: 0
    });
  } catch (error) {
    console.error('Join error:', error);
    return NextResponse.json({ error: 'Failed to join' }, { status: 500 });
  }
}