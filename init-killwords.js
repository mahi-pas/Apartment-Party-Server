const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(process.cwd(), 'party.db');
const db = new Database(dbPath);

try {
  // Check if kill_words table exists
  const table = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='kill_words'").get();
  
  if (!table) {
    console.log('Creating kill_words table...');
    db.exec(`
      CREATE TABLE IF NOT EXISTS kill_words (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word TEXT UNIQUE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      INSERT OR IGNORE INTO kill_words (word) VALUES
        ('bathroom'), ('water'), ('tired'), ('music'), ('snack'), ('phone'),
        ('literally'), ('vibes'), ('aesthetic'), ('sus'), ('bet'), ('vibe'),
        ('chill'), ('hungry'), ('thirsty'), ('dance'), ('song'), ('drink'),
        ('party'), ('fun'), ('cool'), ('nice'), ('wow'), ('okay'),
        ('whatever'), ('sure'), ('maybe'), ('definitely'), ('probably');
    `);
    console.log('kill_words table created with default words');
  } else {
    console.log('kill_words table already exists');
  }
} catch (e) {
  console.error('Error:', e);
}
