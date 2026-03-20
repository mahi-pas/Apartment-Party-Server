import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { fingerprint, score } = await request.json();

    if (!fingerprint || score === undefined) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    // Get user
    const user = db.prepare('SELECT id FROM users WHERE device_fingerprint = ?').get(fingerprint);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Save score
    db.prepare('INSERT INTO stacker_scores (user_id, score) VALUES (?, ?)').run(user.id, score);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Save score error:', error);
    return NextResponse.json({ error: 'Failed to save score' }, { status: 500 });
  }
}