'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';

interface User {
  id: number;
  name: string;
  emoji: string;
  device_fingerprint: string;
  is_online: number;
  has_played_stacker: number;
  created_at: string;
}

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [towerBlocks, setTowerBlocks] = useState(0);
  const [message, setMessage] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [newName, setNewName] = useState('');
  const [killWords, setKillWords] = useState<{id: number, word: string}[]>([]);
  const [newKillWord, setNewKillWord] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password === 'harambe') {
      setIsAuthenticated(true);
      loadData();
    } else {
      setError('Incorrect password');
    }
  };

  const loadData = async () => {
    try {
      // Load users
      const usersRes = await fetch('/api/admin/users');
      const usersData = await usersRes.json();
      setUsers(usersData.users || []);

      // Load tower info
      const towerRes = await fetch('/api/tower');
      const towerData = await towerRes.json();
      setTowerBlocks(towerData.blockCount || 0);

      // Load kill words
      const killWordsRes = await fetch('/api/admin/killwords');
      const killWordsData = await killWordsRes.json();
      setKillWords(killWordsData.words || []);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const resetTower = async () => {
    if (!confirm('Are you sure you want to reset the tower? This will clear all blocks and allow everyone to play again.')) {
      return;
    }

    try {
      const res = await fetch('/api/tower', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      });

      if (res.ok) {
        setMessage('✅ Tower reset successfully!');
        setTowerBlocks(0);
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ Failed to reset tower');
      }
    } catch (error) {
      setMessage('❌ Error resetting tower');
    }
  };

  const removeUser = async (userId: number) => {
    if (!confirm('Are you sure you want to remove this user?')) {
      return;
    }

    try {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });

      if (res.ok) {
        setMessage('✅ User removed successfully!');
        loadData();
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ Failed to remove user');
      }
    } catch (error) {
      setMessage('❌ Error removing user');
    }
  };

  const startEditing = (user: User) => {
    setEditingUser(user);
    setNewName(user.name);
  };

  const saveName = async () => {
    if (!editingUser || !newName.trim()) return;

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: editingUser.id, name: newName.trim() }),
      });

      if (res.ok) {
        setMessage('✅ Name updated successfully!');
        setEditingUser(null);
        loadData();
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ Failed to update name');
      }
    } catch (error) {
      setMessage('❌ Error updating name');
    }
  };

  const addKillWord = async () => {
    if (!newKillWord.trim()) return;
    try {
      const res = await fetch('/api/admin/killwords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: newKillWord.trim() }),
      });
      if (res.ok) {
        setNewKillWord('');
        loadData();
        setMessage('✅ Word added!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        const data = await res.json();
        setMessage('❌ ' + (data.error || 'Failed to add word'));
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      setMessage('❌ Error adding word');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const deleteKillWord = async (id: number) => {
    if (!confirm('Delete this word?')) return;
    try {
      const res = await fetch('/api/admin/killwords', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        loadData();
        setMessage('✅ Word deleted!');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      setMessage('❌ Error deleting word');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  if (!isAuthenticated) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #1a0b2e 0%, #2d1b4e 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}>
        <div style={{
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '2rem',
          border: '2px solid #ff00ff',
          boxShadow: '0 0 30px rgba(255,0,255,0.3)',
          maxWidth: '400px',
          width: '100%',
          textAlign: 'center',
        }}>
          <h1 style={{
            fontFamily: 'VT323, monospace',
            fontSize: '2rem',
            color: '#fff',
            textShadow: '0 0 20px #ff00ff',
            marginBottom: '2rem',
          }}>
            🔐 ADMIN LOGIN
          </h1>

          <form onSubmit={handleLogin}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password..."
              style={{
                width: '100%',
                padding: '1rem',
                fontSize: '1.2rem',
                background: 'rgba(0,0,0,0.3)',
                border: '2px solid #ff00ff',
                borderRadius: '10px',
                color: '#fff',
                marginBottom: '1rem',
                boxSizing: 'border-box',
              }}
            />

            {error && (
              <p style={{ color: '#ff0066', marginBottom: '1rem' }}>{error}</p>
            )}

            <button
              type="submit"
              style={{
                width: '100%',
                padding: '1rem',
                fontSize: '1.2rem',
                fontWeight: 'bold',
                background: 'linear-gradient(135deg, #ff00ff, #00ffff)',
                border: 'none',
                borderRadius: '10px',
                color: '#1a0b2e',
                cursor: 'pointer',
              }}
            >
              LOGIN
            </button>
          </form>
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

      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <h1 style={{
          fontFamily: 'VT323, monospace',
          fontSize: '2.5rem',
          color: '#fff',
          textShadow: '0 0 20px #ff00ff',
          textAlign: 'center',
          marginBottom: '2rem',
        }}>
          🔧 ADMIN PANEL
        </h1>

        {message && (
          <div style={{
            background: 'rgba(0,255,0,0.1)',
            border: '1px solid #00ff00',
            borderRadius: '10px',
            padding: '1rem',
            marginBottom: '2rem',
            textAlign: 'center',
            color: '#00ff00',
          }}>
            {message}
          </div>
        )}

        {/* Tower Control */}
        <div style={{
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '2rem',
          border: '2px solid #ffd700',
          marginBottom: '2rem',
        }}>
          <h2 style={{
            fontFamily: 'VT323, monospace',
            fontSize: '1.8rem',
            color: '#ffd700',
            marginBottom: '1rem',
          }}>
            📦 Tower Control
          </h2>
          
          <p style={{ color: '#fff', marginBottom: '1rem' }}>
            Current tower has <strong>{towerBlocks}</strong> blocks
          </p>

          <button
            onClick={resetTower}
            style={{
              padding: '1rem 2rem',
              fontSize: '1.2rem',
              fontWeight: 'bold',
              background: 'linear-gradient(135deg, #ff0066, #ff00ff)',
              border: 'none',
              borderRadius: '10px',
              color: '#fff',
              cursor: 'pointer',
            }}
          >
            🔄 RESET TOWER
          </button>
        </div>

        {/* Kill Word Management */}
        <div style={{
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '2rem',
          border: '2px solid #ff00ff',
          marginBottom: '2rem',
        }}>
          <h2 style={{
            fontFamily: 'VT323, monospace',
            fontSize: '1.8rem',
            color: '#ff00ff',
            marginBottom: '1rem',
          }}>
            🚫 Kill Word Management
          </h2>

          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <input
                type="text"
                value={newKillWord}
                onChange={(e) => setNewKillWord(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addKillWord()}
                placeholder="Enter kill word..."
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: 'rgba(0,0,0,0.3)',
                  border: '2px solid #ff00ff',
                  borderRadius: '10px',
                  color: '#fff',
                  fontSize: '1rem',
                }}
              />
              <button
                onClick={addKillWord}
                style={{
                  padding: '0.75rem 1.5rem',
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  background: 'linear-gradient(135deg, #ff00ff, #ff0066)',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                ➕ Add
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {killWords.length === 0 ? (
              <p style={{ color: 'rgba(255,255,255,0.5)' }}>No kill words set</p>
            ) : (
              killWords.map((killWord) => (
                <div
                  key={killWord.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 1rem',
                    background: 'rgba(255,0,255,0.2)',
                    border: '1px solid #ff00ff',
                    borderRadius: '20px',
                    color: '#fff',
                  }}
                >
                  <span>{killWord.word}</span>
                  <button
                    onClick={() => deleteKillWord(killWord.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#ff0066',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      padding: '0',
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* User Management */}
        <div style={{
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '2rem',
          border: '2px solid #00ffff',
        }}>
          <h2 style={{
            fontFamily: 'VT323, monospace',
            fontSize: '1.8rem',
            color: '#00ffff',
            marginBottom: '1rem',
          }}>
            👥 Guest List Management
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {users.map((user) => (
              <div
                key={user.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  background: 'rgba(0,0,0,0.3)',
                  borderRadius: '10px',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>{user.emoji}</span>
                  
                  {editingUser?.id === user.id ? (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        style={{
                          padding: '0.5rem',
                          background: 'rgba(255,255,255,0.1)',
                          border: '1px solid #ff00ff',
                          borderRadius: '5px',
                          color: '#fff',
                        }}
                      />
                      <button
                        onClick={saveName}
                        style={{
                          padding: '0.5rem 1rem',
                          background: '#00ff00',
                          border: 'none',
                          borderRadius: '5px',
                          color: '#1a0b2e',
                          cursor: 'pointer',
                        }}
                      >
                        ✅
                      </button>
                      <button
                        onClick={() => setEditingUser(null)}
                        style={{
                          padding: '0.5rem 1rem',
                          background: '#ff0066',
                          border: 'none',
                          borderRadius: '5px',
                          color: '#fff',
                          cursor: 'pointer',
                        }}
                      >
                        ❌
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p style={{ color: '#fff', fontWeight: 'bold' }}>{user.name}</p>
                      <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem' }}>
                        Joined: {new Date(user.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => startEditing(user)}
                    style={{
                      padding: '0.5rem 1rem',
                      background: 'rgba(255,215,0,0.2)',
                      border: '1px solid #ffd700',
                      borderRadius: '5px',
                      color: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => removeUser(user.id)}
                    style={{
                      padding: '0.5rem 1rem',
                      background: 'rgba(255,0,100,0.2)',
                      border: '1px solid #ff0066',
                      borderRadius: '5px',
                      color: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    🗑️ Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
