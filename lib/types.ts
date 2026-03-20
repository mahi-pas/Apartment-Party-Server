export interface User {
  id: number;
  device_fingerprint: string;
  name: string;
  emoji: string;
  is_online: number;
  has_played_stacker: number;
  created_at: string;
  last_active: string;
}

export interface StackerScore {
  id: number;
  user_id: number;
  score: number;
  created_at: string;
  user?: User;
}

export interface KillWordAssignment {
  id: number;
  assassin_id: number;
  target_id: number;
  word: string;
  status: 'active' | 'completed' | 'expired';
  created_at: string;
  completed_at?: string;
  target?: User;
}

export interface KillWordPoint {
  id: number;
  assassin_id: number;
  target_id: number;
  word: string;
  points: number;
  timestamp: string;
}

export interface LeaderboardEntry {
  user_id: number;
  name: string;
  emoji: string;
  total_points: number;
}
