'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function JoinPage() {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🎉');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    // Check if already joined
    const fingerprint = localStorage.getItem('deviceFingerprint');
    if (fingerprint) {
      fetch(`/api/user/check?fingerprint=${fingerprint}`)
        .then(res => res.json())
        .then(data => {
          if (data.exists) {
            if (data.hasPlayedStacker) {
              router.push('/party');
            } else {
              router.push('/stacker');
            }
          }
        });
    }
  }, [router]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter your name!');
      return;
    }

    setIsLoading(true);
    setError('');

    // Generate device fingerprint
    const fingerprint = Math.random().toString(36).substring(2, 15) + 
                       Math.random().toString(36).substring(2, 15);
    localStorage.setItem('deviceFingerprint', fingerprint);

    try {
      const res = await fetch('/api/user/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), emoji, fingerprint }),
      });

      if (res.ok) {
        router.push('/stacker');
      } else {
        const data = await res.json();
        setError(data.error || 'Something went wrong!');
      }
    } catch {
      setError('Network error!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      background: `
        linear-gradient(135deg, #1a0b2e 0%, #2d1b4e 50%, #1a0b2e 100%)
      `,
    }}>
      {/* Vaporwave Grid Background */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '50vh',
        background: `
          linear-gradient(transparent 0%, rgba(255,0,255,0.1) 100%),
          repeating-linear-gradient(
            90deg,
            transparent,
            transparent 50px,
            rgba(0,255,255,0.1) 50px,
            rgba(0,255,255,0.1) 51px
          )
        `,
        transform: 'perspective(500px) rotateX(60deg)',
        transformOrigin: 'bottom',
        zIndex: 0,
      }} />

      <div style={{
        position: 'relative',
        zIndex: 1,
        textAlign: 'center',
        maxWidth: '500px',
        width: '100%',
      }}>
        {/* Neon Title */}
        <h1 style={{
          fontFamily: 'VT323, monospace',
          fontSize: '4rem',
          margin: '0 0 1rem 0',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          textShadow: '0 0 20px #ff00ff, 0 0 40px #ff00ff, 0 0 60px #ff00ff',
          color: '#fff',
          animation: 'pulse 2s ease-in-out infinite',
        }}>
          PARTY CENTRAL
        </h1>

        <p style={{
          fontSize: '1.2rem',
          color: '#00ffff',
          marginBottom: '2rem',
          textShadow: '0 0 10px #00ffff',
        }}>
          Enter the zone. Play the games. Claim your glory.
        </p>

        <form onSubmit={handleJoin} style={{
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(10px)',
          padding: '2rem',
          borderRadius: '20px',
          border: '1px solid rgba(255,0,255,0.3)',
          boxShadow: '0 0 30px rgba(255,0,255,0.2)',
        }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              marginBottom: '0.5rem',
              color: '#00ffff',
              fontSize: '0.9rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}>
              Your Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name..."
              maxLength={20}
              style={{
                width: '100%',
                padding: '1rem',
                fontSize: '1.2rem',
                background: 'rgba(0,0,0,0.3)',
                border: '2px solid #ff00ff',
                borderRadius: '10px',
                color: '#fff',
                outline: 'none',
                transition: 'all 0.3s',
                boxSizing: 'border-box',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#00ffff';
                e.target.style.boxShadow = '0 0 20px rgba(0,255,255,0.5)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#ff00ff';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              marginBottom: '0.5rem',
              color: '#00ffff',
              fontSize: '0.9rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}>
              Choose Your Emoji Icon
            </label>
            <input
              type="text"
              value={emoji}
              onChange={(e) => setEmoji(e.target.value.slice(0, 2))}
              placeholder="🎉"
              maxLength={2}
              style={{
                width: '100%',
                padding: '1rem',
                fontSize: '2rem',
                textAlign: 'center',
                background: 'rgba(0,0,0,0.3)',
                border: '2px solid #ff00ff',
                borderRadius: '10px',
                color: '#fff',
                outline: 'none',
                transition: 'all 0.3s',
                boxSizing: 'border-box',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#00ffff';
                e.target.style.boxShadow = '0 0 20px rgba(0,255,255,0.5)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#ff00ff';
                e.target.style.boxShadow = 'none';
              }}
            />
            <p style={{
              fontSize: '0.8rem',
              color: 'rgba(255,255,255,0.5)',
              marginTop: '0.5rem',
            }}>
              Tap to change. Any emoji works!
            </p>
          </div>

          {error && (
            <p style={{
              color: '#ff0066',
              marginBottom: '1rem',
              textShadow: '0 0 10px #ff0066',
            }}>
              ⚠️ {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '1rem 2rem',
              fontSize: '1.2rem',
              fontWeight: 'bold',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              background: isLoading ? 'rgba(255,0,255,0.3)' : 'linear-gradient(135deg, #ff00ff 0%, #00ffff 100%)',
              border: 'none',
              borderRadius: '10px',
              color: '#1a0b2e',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s',
              boxShadow: '0 0 20px rgba(255,0,255,0.5)',
            }}
            onMouseEnter={(e) => {
              if (!isLoading) {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = '0 0 40px rgba(255,0,255,0.8)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 0 20px rgba(255,0,255,0.5)';
            }}
          >
            {isLoading ? 'ENTERING...' : 'ENTER THE PARTY 🚀'}
          </button>
        </form>

        <p style={{
          marginTop: '2rem',
          fontSize: '0.9rem',
          color: 'rgba(255,255,255,0.4)',
        }}>
          Access at: party.local
        </p>
      </div>

      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.8; }
        }
      `}</style>
    </div>
  );
}