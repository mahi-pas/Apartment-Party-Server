import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const words = db.prepare('SELECT id, word FROM kill_words ORDER BY word ASC').all();
    return NextResponse.json({ words });
  } catch (error) {
    console.error('Get kill words error:', error);
    return NextResponse.json({ error: 'Failed to get kill words' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { word } = await request.json();

    if (!word || typeof word !== 'string' || word.trim().length === 0) {
      return NextResponse.json({ error: 'Invalid word' }, { status: 400 });
    }

    const cleanWord = word.trim().toLowerCase();

    try {
      db.prepare('INSERT INTO kill_words (word) VALUES (?)').run(cleanWord);
      return NextResponse.json({ success: true, word: cleanWord });
    } catch (e: any) {
      if (e.message && e.message.includes('UNIQUE')) {
        return NextResponse.json({ error: 'Word already exists' }, { status: 409 });
      }
      throw e;
    }
  } catch (error) {
    console.error('Add kill word error:', error);
    return NextResponse.json({ error: 'Failed to add word' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = await request.json();

    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }

    db.prepare('DELETE FROM kill_words WHERE id = ?').run(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete kill word error:', error);
    return NextResponse.json({ error: 'Failed to delete word' }, { status: 500 });
  }
}