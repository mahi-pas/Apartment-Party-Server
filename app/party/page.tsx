'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';

interface Assignment {
  id: number;
  target_name: string;
  target_emoji: string;
  word: string;
}

interface LeaderboardEntry {
  user_id: number;
  name: string;
  emoji: string;
  total_points: number;
}

interface OnlineUser {
  id: number;
  name: string;
  emoji: string;
}

interface RecentKill {
  assassin_name: string;
  assassin_emoji: string;
  target_name: string;
  target_emoji: string;
  word: string;
}

export default function PartyPage() {
  const [user, setUser] = useState<{name: string, emoji: string} | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(true);
  const [killLeaderboard, setKillLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [recentKills, setRecentKills] = useState<RecentKill[]>([]);
  const [completing, setCompleting] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const router = useRouter();

  // Check if mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Load user and check auth
  useEffect(() => {
    const fingerprint = localStorage.getItem('deviceFingerprint');
    if (!fingerprint) {
      router.push('/');
      return;
    }

    // Check if user exists (only redirect if not in database)
    fetch(`/api/user/check?fingerprint=${fingerprint}`)
      .then(res => res.json())
      .then(data => {
        if (!data.exists) {
          router.push('/');
        } else {
          // If on party page, just show content
          // (don't force stacker redirect - they might have passed it already)
          setChecking(false);
        }
      });

    // Get user info
    fetch(`/api/user/info?fingerprint=${fingerprint}`)
      .then(res => res.json())
      .then(data => {
        if (data.user) {
          setUser(data.user);
        }
      });
  }, [router]);

  // Load assignment
  const loadAssignment = useCallback(async () => {
    const fingerprint = localStorage.getItem('deviceFingerprint');
    if (!fingerprint) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/killword/assignment?fingerprint=${fingerprint}`);
      const data = await res.json();
      setAssignment(data.assignment);
    } catch (error) {
      console.error('Failed to load assignment:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load leaderboard and online users
  const loadLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/leaderboard');
      const data = await res.json();
      setKillLeaderboard(data.killLeaderboard || []);
      setOnlineUsers(data.onlineUsers || []);
      setRecentKills(data.recentKills || []);
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
    }
  }, []);

  // Heartbeat to keep user online
  useEffect(() => {
    const fingerprint = localStorage.getItem('deviceFingerprint');
    if (!fingerprint) return;

    // Mark online initially
    fetch('/api/user/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fingerprint, online: true }),
    });

    // Heartbeat every 30 seconds
    const heartbeat = setInterval(() => {
      fetch('/api/user/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fingerprint, online: true }),
      });
    }, 30000);

    // Mark offline on page unload
    const handleUnload = () => {
      navigator.sendBeacon('/api/user/status', 
        JSON.stringify({ fingerprint, online: false }));
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      clearInterval(heartbeat);
      window.removeEventListener('beforeunload', handleUnload);
      // Mark offline
      fetch('/api/user/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fingerprint, online: false }),
      });
    };
  }, []);

  useEffect(() => {
    loadAssignment();
    loadLeaderboard();

    // Refresh every 10 seconds
    const interval = setInterval(() => {
      loadLeaderboard();
    }, 10000);

    return () => clearInterval(interval);
  }, [loadAssignment, loadLeaderboard]);

  const handleComplete = async (targetLeft: boolean = false) => {
    if (!assignment || completing) return;

    setCompleting(true);
    const fingerprint = localStorage.getItem('deviceFingerprint');
    
    try {
      const res = await fetch('/api/killword/assignment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fingerprint,
          assignmentId: assignment.id,
          targetLeft
        }),
      });

      const data = await res.json();
      if (data.success) {
        setAssignment(data.newAssignment);
        loadLeaderboard();
      }
    } catch (error) {
      console.error('Failed to complete:', error);
    } finally {
      setCompleting(false);
    }
  };

  if (checking) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #1a0b2e 0%, #2d1b4e 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{
          textAlign: 'center',
          color: '#00ffff',
        }}>
          <div style={{
            fontSize: '3rem',
            marginBottom: '1rem',
            animation: 'pulse 1s infinite',
          }}>
            🎉
          </div>
          <p style={{
            fontSize: '1.5rem',
            fontFamily: 'VT323, monospace',
          }}>
            Loading party...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(180deg, #1a0b2e 0%, #2d1b4e 100%)',
      padding: '120px 1rem 1rem 1rem',
    }}>
      <Navigation />
      
      {/* Header */}
      <div style={{
        textAlign: 'center',
        marginBottom: '2rem',
        padding: '1rem',
        background: 'rgba(255,255,255,0.05)',
        borderRadius: '15px',
        border: '1px solid rgba(255,0,255,0.3)',
      }}>
        <h1 style={{
          fontFamily: 'VT323, monospace',
          fontSize: '2.5rem',
          margin: 0,
          color: '#fff',
          textShadow: '0 0 20px #ff00ff',
        }}>
          🎉 PARTY CENTRAL 🎉
        </h1>
        {user && (
          <p style={{
            color: '#00ffff',
            fontSize: '1.2rem',
            margin: '0.5rem 0 0 0',
          }}>
            Welcome, {user.emoji} {user.name}
          </p>
        )}
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '1fr 300px',
        gap: '1.5rem',
        maxWidth: '1200px',
        margin: '0 auto',
      }}>
        {/* Main Content */}
        <div>
          {/* Kill Word Game */}
          <div id="killword" style={{
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '2rem',
            border: '2px solid #ff00ff',
            boxShadow: '0 0 30px rgba(255,0,255,0.2)',
            marginBottom: '1.5rem',
            scrollMarginTop: '140px',
          }}>
            <h2 style={{
              fontFamily: 'VT323, monospace',
              fontSize: '2rem',
              margin: '0 0 1.5rem 0',
              color: '#ff0066',
              textShadow: '0 0 10px #ff0066',
            }}>
              💀 KILL WORD
            </h2>

            {loading ? (
              <p style={{ color: '#00ffff', textAlign: 'center' }}>Loading your mission...</p>
            ) : assignment ? (
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  background: 'rgba(0,0,0,0.3)',
                  padding: '2rem',
                  borderRadius: '15px',
                  marginBottom: '1.5rem',
                }}>
                  <p style={{
                    fontSize: '1.2rem',
                    color: '#00ffff',
                    marginBottom: '1rem',
                  }}>
                    Your Target:
                  </p>
                  <div style={{
                    fontSize: '4rem',
                    marginBottom: '0.5rem',
                  }}>
                    {assignment.target_emoji}
                  </div>
                  <p style={{
                    fontSize: '1.5rem',
                    color: '#fff',
                    fontWeight: 'bold',
                    marginBottom: '1.5rem',
                  }}>
                    {assignment.target_name}
                  </p>
                  
                  <p style={{
                    fontSize: '1rem',
                    color: '#00ffff',
                    marginBottom: '0.5rem',
                  }}>
                    Make them say:
                  </p>
                  <div style={{
                    fontSize: '3rem',
                    fontWeight: 'bold',
                    color: '#ff00ff',
                    textShadow: '0 0 20px #ff00ff',
                    fontFamily: 'VT323, monospace',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    padding: '1rem',
                    background: 'rgba(255,0,255,0.1)',
                    borderRadius: '10px',
                    border: '2px solid #ff00ff',
                  }}>
                    "{assignment.word}"
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  flexDirection: isMobile ? 'column' : 'row',
                  gap: '1rem',
                  justifyContent: 'center',
                }}>
                  <button
                    onClick={() => handleComplete(false)}
                    disabled={completing}
                    style={{
                      padding: isMobile ? '1.2rem 2rem' : '1rem 2rem',
                      fontSize: isMobile ? '1.3rem' : '1.2rem',
                      fontWeight: 'bold',
                      background: 'linear-gradient(135deg, #00ff00, #00ffff)',
                      border: 'none',
                      borderRadius: '10px',
                      color: '#1a0b2e',
                      cursor: completing ? 'not-allowed' : 'pointer',
                      boxShadow: '0 0 20px rgba(0,255,0,0.5)',
                      width: isMobile ? '100%' : 'auto',
                    }}
                  >
                    ✅ GOT THEM!
                  </button>
                  
                  <button
                    onClick={() => handleComplete(true)}
                    disabled={completing}
                    style={{
                      padding: isMobile ? '1.2rem 2rem' : '1rem 2rem',
                      fontSize: isMobile ? '1.2rem' : '1rem',
                      background: 'rgba(255,255,255,0.1)',
                      border: '2px solid #ff00ff',
                      borderRadius: '10px',
                      color: '#fff',
                      cursor: completing ? 'not-allowed' : 'pointer',
                      width: isMobile ? '100%' : 'auto',
                    }}
                  >
                    🚫 Target Left
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ color: '#00ffff', textAlign: 'center' }}>
                Waiting for more party guests to join...
              </p>
            )}
          </div>

          {/* Recent Activity */}
          <div style={{
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '1.5rem',
            border: '1px solid rgba(0,255,255,0.3)',
          }}>
            <h3 style={{
              fontFamily: 'VT323, monospace',
              fontSize: '1.5rem',
              margin: '0 0 1rem 0',
              color: '#00ffff',
            }}>
              🎯 Recent Kills
            </h3>
            
            {recentKills.length === 0 ? (
              <p style={{ color: 'rgba(255,255,255,0.5)' }}>No kills yet. Be the first!</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {recentKills.map((kill, idx) => (
                  <div key={idx} style={{
                    padding: '0.75rem',
                    background: 'rgba(0,0,0,0.3)',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}>
                    <span>{kill.assassin_emoji} {kill.assassin_name}</span>
                    <span style={{ color: '#ff0066' }}>💀 killed</span>
                    <span>{kill.target_emoji} {kill.target_name}</span>
                    <span style={{ color: '#00ffff' }}>with "{kill.word}"</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Leaderboard */}
          <div id="leaderboard" style={{
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '1.5rem',
            border: '2px solid #00ffff',
            boxShadow: '0 0 20px rgba(0,255,255,0.2)',
            marginBottom: '1.5rem',
            scrollMarginTop: '140px',
          }}>
            <h3 style={{
              fontFamily: 'VT323, monospace',
              fontSize: '1.5rem',
              margin: '0 0 1rem 0',
              color: '#ffd700',
              textAlign: 'center',
              textShadow: '0 0 10px #ffd700',
            }}>
              🏆 LEADERBOARD
            </h3>
            
            {killLeaderboard.length === 0 ? (
              <p style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center' }}>
                No points yet!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '0.75rem' : '0.5rem' }}>
                {killLeaderboard.map((entry, idx) => (
                  <div key={entry.user_id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: isMobile ? '1rem' : '0.75rem',
                    background: idx === 0 ? 'rgba(255,215,0,0.2)' : 'rgba(0,0,0,0.3)',
                    borderRadius: '8px',
                    border: idx === 0 ? '1px solid #ffd700' : 'none',
                    minHeight: isMobile ? '48px' : 'auto',
                    fontSize: isMobile ? '1.1rem' : '1rem',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '0.75rem' : '0.5rem' }}>
                      <span style={{
                        fontWeight: 'bold',
                        color: idx === 0 ? '#ffd700' : idx === 1 ? '#c0c0c0' : idx === 2 ? '#cd7f32' : '#fff',
                        fontSize: isMobile ? '1.2rem' : '1rem',
                      }}>
                        #{idx + 1}
                      </span>
                      <span style={{ fontSize: isMobile ? '1.1rem' : '1rem' }}>{entry.emoji} {entry.name}</span>
                    </div>
                    <span style={{
                      fontWeight: 'bold',
                      color: '#00ffff',
                      fontSize: isMobile ? '1.1rem' : '1rem',
                    }}>
                      {entry.total_points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Online Users */}
          <div style={{
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(10px)',
            borderRadius: '20px',
            padding: '1.5rem',
            border: '1px solid rgba(255,0,255,0.3)',
          }}>
            <h3 style={{
              fontFamily: 'VT323, monospace',
              fontSize: '1.5rem',
              margin: '0 0 1rem 0',
              color: '#00ff00',
              textAlign: 'center',
            }}>
              👥 ONLINE ({onlineUsers.length})
            </h3>
            
            <div style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '0.5rem',
              maxHeight: '300px',
              overflowY: 'auto',
            }}>
              {onlineUsers.map((u) => (
                <div key={u.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.5rem',
                  background: 'rgba(0,0,0,0.3)',
                  borderRadius: '8px',
                }}>
                  <span style={{
                    width: '8px',
                    height: '8px',
                    background: '#00ff00',
                    borderRadius: '50%',
                    boxShadow: '0 0 10px #00ff00',
                  }} />
                  <span>{u.emoji} {u.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}