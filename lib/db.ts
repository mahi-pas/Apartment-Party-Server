import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'party.db');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_fingerprint TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    emoji TEXT NOT NULL,
    is_online INTEGER DEFAULT 1,
    has_played_stacker INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_active DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS stacker_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS kill_word_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assassin_id INTEGER NOT NULL,
    target_id INTEGER NOT NULL,
    word TEXT NOT NULL,
    status TEXT DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY (assassin_id) REFERENCES users(id),
    FOREIGN KEY (target_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS kill_word_points (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assassin_id INTEGER NOT NULL,
    target_id INTEGER NOT NULL,
    word TEXT NOT NULL,
    points INTEGER DEFAULT 1,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assassin_id) REFERENCES users(id),
    FOREIGN KEY (target_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS shared_stacker_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    tower_data TEXT NOT NULL,
    current_level INTEGER DEFAULT 1,
    current_player_id INTEGER,
    current_player_name TEXT,
    current_player_emoji TEXT,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (current_player_id) REFERENCES users(id)
  );

  -- Initialize shared state if not exists
  INSERT OR IGNORE INTO shared_stacker_state (id, tower_data, current_level) 
  VALUES (1, '[]', 1);

  CREATE TABLE IF NOT EXISTS kill_words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Insert default kill words if table is empty
  INSERT OR IGNORE INTO kill_words (word) VALUES
    ('bathroom'), ('water'), ('tired'), ('music'), ('snack'), ('phone'),
    ('literally'), ('vibes'), ('aesthetic'), ('sus'), ('bet'), ('vibe'),
    ('chill'), ('hungry'), ('thirsty'), ('dance'), ('song'), ('drink'),
    ('party'), ('fun'), ('cool'), ('nice'), ('wow'), ('okay'),
    ('whatever'), ('sure'), ('maybe'), ('definitely'), ('probably');

  CREATE INDEX IF NOT EXISTS idx_users_fingerprint ON users(device_fingerprint);
  CREATE INDEX IF NOT EXISTS idx_users_online ON users(is_online);
  CREATE INDEX IF NOT EXISTS idx_stacker_user ON stacker_scores(user_id);
  CREATE INDEX IF NOT EXISTS idx_kill_assignments_assassin ON kill_word_assignments(assassin_id);
  CREATE INDEX IF NOT EXISTS idx_kill_assignments_status ON kill_word_assignments(status);
`);

export default db;