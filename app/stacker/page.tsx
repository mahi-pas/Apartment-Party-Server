'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';

interface TowerBlock {
  block_index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  user_name: string;
  user_emoji: string;
  dropped_at: string;
}

interface User {
  name: string;
  emoji: string;
}

type GameState = 'checking' | 'canPlay' | 'alreadyPlayed' | 'dropping' | 'gameOver';

const BLOCK_HEIGHT = 30;
const BASE_SPEED = 4;
const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 700;
const GROUND_Y = 620;

export default function StackerPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>('checking');
  const [towerBlocks, setTowerBlocks] = useState<TowerBlock[]>([]);
  const [sessionId, setSessionId] = useState<number>(1);
  const [user, setUser] = useState<User | null>(null);
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  const [missedBy, setMissedBy] = useState<string | null>(null);
  const [hasPlayedInSession, setHasPlayedInSession] = useState(false);
  const [lastSync, setLastSync] = useState<Date>(new Date());
  const router = useRouter();

  // Animation refs
  const animationRef = useRef<number>(0);
  const currentBlockXRef = useRef<number>(50); // Start from left
  const directionRef = useRef<number>(1);
  const currentBlockWidthRef = useRef<number>(200); // Starting width
  const targetYRef = useRef<number>(0);

  // Load user on mount
  useEffect(() => {
    const fp = localStorage.getItem('deviceFingerprint');
    if (!fp) {
      router.push('/');
      return;
    }
    setFingerprint(fp);

    fetch(`/api/user/info?fingerprint=${fp}`)
      .then(res => res.json())
      .then(data => {
        if (data.user) {
          setUser(data.user);
        }
      });
  }, [router]);

  // Check tower status and load blocks
  const checkTowerStatus = useCallback(async () => {
    if (!fingerprint) return;

    try {
      const response = await fetch('/api/tower', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fingerprint, action: 'check' }),
      });

      const data = await response.json();
      
      if (data.blocks) {
        setTowerBlocks(data.blocks);
        // Calculate next block width based on last block
        if (data.blocks.length > 0) {
          const lastBlock = data.blocks[data.blocks.length - 1];
          currentBlockWidthRef.current = lastBlock.width;
        } else {
          currentBlockWidthRef.current = 200; // Base width for first block
        }
      }
      if (data.sessionId) {
        setSessionId(data.sessionId);
      }
      if (data.hasDropped !== undefined) {
        setHasPlayedInSession(data.hasDropped);
      }

      setGameState('canPlay');
    } catch (error) {
      console.error('Failed to check tower:', error);
    }
  }, [fingerprint]);

  // Initial check
  useEffect(() => {
    if (fingerprint) {
      checkTowerStatus();
    }
  }, [fingerprint, checkTowerStatus]);

  // Polling for new blocks
  useEffect(() => {
    if (!fingerprint || gameState === 'dropping') return;
    
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch('/api/tower', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fingerprint, action: 'check' }),
        });
        const data = await response.json();
        
        if (data.blocks && data.blocks.length !== towerBlocks.length) {
          // Tower has been updated by others
          setTowerBlocks(data.blocks);
          setLastSync(new Date());
          if (data.blocks.length > 0) {
            const lastBlock = data.blocks[data.blocks.length - 1];
            currentBlockWidthRef.current = lastBlock.width;
          }
        }
      } catch (error) {
        console.error('Poll error:', error);
      }
    }, 3000);
    
    return () => clearInterval(pollInterval);
  }, [fingerprint, gameState, towerBlocks.length]);

  // Calculate target Y position for next block
  const getTargetY = useCallback(() => {
    const blockCount = towerBlocks.length;
    return GROUND_Y - (blockCount + 1) * BLOCK_HEIGHT;
  }, [towerBlocks.length]);

  // Initialize current block position
  useEffect(() => {
    if (gameState === 'canPlay') {
      currentBlockXRef.current = 50;
      directionRef.current = 1;
      targetYRef.current = getTargetY();
    }
  }, [gameState, getTargetY]);

  // Draw the game
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#1a0b2e';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw grid background
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < CANVAS_WIDTH; i += 40) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let i = 0; i < CANVAS_HEIGHT; i += 40) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(CANVAS_WIDTH, i);
      ctx.stroke();
    }

    // Draw ground line
    ctx.strokeStyle = '#ff00ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + BLOCK_HEIGHT);
    ctx.lineTo(CANVAS_WIDTH, GROUND_Y + BLOCK_HEIGHT);
    ctx.stroke();

    // Draw existing tower blocks
    towerBlocks.forEach((block, index) => {
      const y = GROUND_Y - (index + 1) * BLOCK_HEIGHT;
      
      // Block gradient
      const hue = (index * 45) % 360;
      const gradient = ctx.createLinearGradient(block.x, y, block.x + block.width, y + BLOCK_HEIGHT);
      gradient.addColorStop(0, `hsl(${hue}, 100%, 60%)`);
      gradient.addColorStop(1, `hsl(${hue + 30}, 100%, 50%)`);
      
      ctx.fillStyle = gradient;
      ctx.shadowBlur = 15;
      ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
      ctx.fillRect(block.x, y, block.width, BLOCK_HEIGHT);
      ctx.shadowBlur = 0;

      // Block border
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(block.x, y, block.width, BLOCK_HEIGHT);

      // User info text
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px VT323, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      const time = new Date(block.dropped_at).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      const text = `${block.user_emoji} ${block.user_name} ${time}`;
      
      // Show text inside block if wide enough, otherwise above it
      if (block.width > 80) {
        ctx.fillText(text, block.x + block.width / 2, y + BLOCK_HEIGHT / 2);
      } else {
        // Draw text above the block for small blocks
        ctx.fillStyle = '#00ffff';
        ctx.font = 'bold 11px VT323, monospace';
        ctx.fillText(text, block.x + block.width / 2, y - 8);
      }
    });

    // Draw current moving block
    if ((gameState === 'canPlay' || gameState === 'dropping') && towerBlocks.length >= 0) {
      const blockWidth = currentBlockWidthRef.current;
      const blockY = targetYRef.current;
      const x = currentBlockXRef.current;
      
      // Moving block gradient
      const gradient = ctx.createLinearGradient(x, blockY, x + blockWidth, blockY + BLOCK_HEIGHT);
      gradient.addColorStop(0, '#ff00ff');
      gradient.addColorStop(1, '#00ffff');
      
      ctx.fillStyle = gradient;
      ctx.shadowBlur = 25;
      ctx.shadowColor = '#ff00ff';
      ctx.fillRect(x, blockY, blockWidth, BLOCK_HEIGHT);
      ctx.shadowBlur = 0;

      // Block border
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, blockY, blockWidth, BLOCK_HEIGHT);

      // Show "YOUR BLOCK" text above
      ctx.fillStyle = '#00ffff';
      ctx.font = 'bold 16px VT323, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('👇 YOUR BLOCK', x + blockWidth / 2, blockY - 15);
    }

    // Draw tower stats
    ctx.fillStyle = '#00ffff';
    ctx.font = 'bold 20px VT323, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`TOWER HEIGHT: ${towerBlocks.length}`, 20, 40);
    ctx.fillText(`SESSION #${sessionId}`, 20, 70);

    // Draw player status
    ctx.textAlign = 'right';
    if (hasPlayedInSession) {
      ctx.fillStyle = '#00ff00';
      ctx.fillText('✅ You placed a block this session!', CANVAS_WIDTH - 20, 40);
    } else if (gameState === 'canPlay') {
      ctx.fillStyle = '#ff00ff';
      ctx.fillText('🔥 Your turn to drop!', CANVAS_WIDTH - 20, 40);
    }

    // Draw instructions
    if (gameState === 'canPlay' && towerBlocks.length === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.font = 'bold 18px VT323, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Start the tower! Drop anywhere on the ground.', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 80);
    }
  }, [gameState, towerBlocks, sessionId, hasPlayedInSession]);

  // Animation loop
  useEffect(() => {
    const animate = () => {
      if (gameState === 'canPlay') {
        const blockWidth = currentBlockWidthRef.current;
        const level = towerBlocks.length;
        const speed = BASE_SPEED + level * 0.2;

        currentBlockXRef.current += speed * directionRef.current;

        // Bounce off walls
        if (currentBlockXRef.current <= 0) {
          currentBlockXRef.current = 0;
          directionRef.current = 1;
        }
        if (currentBlockXRef.current + blockWidth >= CANVAS_WIDTH) {
          currentBlockXRef.current = CANVAS_WIDTH - blockWidth;
          directionRef.current = -1;
        }
      }

      draw();
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [gameState, towerBlocks, draw]);

  // Handle drop action
  const handleDrop = async () => {
    if (gameState !== 'canPlay' || !fingerprint) return;

    // Fetch fresh tower state before dropping
    let freshTowerBlocks = towerBlocks;
    try {
      const response = await fetch('/api/tower', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fingerprint, action: 'check' }),
      });
      const data = await response.json();
      
      if (data.blocks) {
        freshTowerBlocks = data.blocks;
        // Update local state if tower has changed
        if (data.blocks.length !== towerBlocks.length) {
          setTowerBlocks(data.blocks);
          setLastSync(new Date());
          if (data.blocks.length > 0) {
            currentBlockWidthRef.current = data.blocks[data.blocks.length - 1].width;
          }
        }
      }
    } catch (error) {
      console.error('Failed to fetch fresh tower state:', error);
      // Continue with local state if fetch fails
    }

    setGameState('dropping');

    const currentX = currentBlockXRef.current;
    const currentWidth = currentBlockWidthRef.current;
    const currentY = targetYRef.current;
    
    let finalX: number;
    let finalWidth: number;
    let isHit: boolean;

    if (freshTowerBlocks.length === 0) {
      // First block - just place it anywhere
      finalX = currentX;
      finalWidth = currentWidth;
      isHit = true;
    } else {
      // Get the block below using fresh data
      const blockBelow = freshTowerBlocks[freshTowerBlocks.length - 1];
      
      // Calculate overlap
      const currentRight = currentX + currentWidth;
      const belowRight = blockBelow.x + blockBelow.width;
      
      const overlapLeft = Math.max(currentX, blockBelow.x);
      const overlapRight = Math.min(currentRight, belowRight);
      const overlapWidth = overlapRight - overlapLeft;
      
      if (overlapWidth <= 0) {
        // No overlap - complete miss!
        isHit = false;
      } else {
        // There's overlap - keep only the overlapping part
        isHit = true;
        finalX = overlapLeft;
        finalWidth = overlapWidth;
      }
    }

    if (!isHit) {
      // Missed - tower collapses!
      handleMiss();
      return;
    }

    // Animate the drop
    await new Promise(resolve => setTimeout(resolve, 200));

    // Save block to database
    try {
      const response = await fetch('/api/tower', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fingerprint,
          action: 'drop',
          block: {
            index: towerBlocks.length,
            x: finalX,
            y: currentY,
            width: finalWidth,
            height: BLOCK_HEIGHT
          }
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Update local state immediately for smooth animation
        const newBlock: TowerBlock = {
          block_index: freshTowerBlocks.length,
          x: finalX,
          y: currentY,
          width: finalWidth,
          height: BLOCK_HEIGHT,
          user_name: user?.name || 'Unknown',
          user_emoji: user?.emoji || '❓',
          dropped_at: new Date().toISOString()
        };
        setTowerBlocks([...freshTowerBlocks, newBlock]);
        
        // Update refs for next block
        currentBlockWidthRef.current = finalWidth;
        currentBlockXRef.current = finalX;
        
        setHasPlayedInSession(true);
        setGameState('alreadyPlayed');
      } else {
        // API returned error
        console.error('API error:', data.error || 'Unknown error');
        setGameState('canPlay');
      }
    } catch (error) {
      console.error('Failed to drop block:', error);
      setGameState('canPlay');
    }
  };

  // Handle miss (tower collapse)
  const handleMiss = async () => {
    if (!fingerprint || !user) return;

    setMissedBy(user.name);
    
    // Visual fall animation
    await new Promise(resolve => setTimeout(resolve, 800));

    // Reset tower
    try {
      await fetch('/api/tower', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fingerprint,
          action: 'reset'
        }),
      });

      setTowerBlocks([]);
      setHasPlayedInSession(false);
      currentBlockWidthRef.current = 200;
      setGameState('gameOver');
    } catch (error) {
      console.error('Failed to reset tower:', error);
    }
  };

  // Handle play again
  const handlePlayAgain = () => {
    // Reload page to sync with database
    window.location.reload();
  };

  // Handle continue after game over
  const handleContinue = () => {
    setGameState('canPlay');
    setMissedBy(null);
    setHasPlayedInSession(false);
  };

  if (gameState === 'checking') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #1a0b2e 0%, #2d1b4e 50%, #1a0b2e 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <Navigation />
        <div style={{ textAlign: 'center', color: '#00ffff', marginTop: '120px' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🏗️</div>
          <p style={{ fontSize: '1.5rem', fontFamily: 'VT323, monospace' }}>Loading Tower...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(180deg, #1a0b2e 0%, #2d1b4e 50%, #1a0b2e 100%)',
      padding: '120px 1rem 2rem 1rem',
    }}>
      <Navigation />

      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '1.5rem',
        }}>
          <h1 style={{
            fontFamily: 'VT323, monospace',
            fontSize: 'clamp(2rem, 8vw, 3.5rem)',
            margin: 0,
            background: 'linear-gradient(135deg, #ff00ff, #00ffff)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            textShadow: '0 0 30px rgba(255,0,255,0.5)',
          }}>
            🏗️ TOWER STACKER
          </h1>
          
          {user && (
            <p style={{ 
              color: '#00ffff', 
              fontSize: '1.1rem', 
              margin: '0.5rem 0',
              fontFamily: 'VT323, monospace'
            }}>
              Playing as: {user.emoji} {user.name}
            </p>
          )}
          
          <p style={{ 
            color: 'rgba(255,255,255,0.7)', 
            fontSize: '0.95rem', 
            margin: '0.5rem 0',
            maxWidth: '500px',
            marginLeft: 'auto',
            marginRight: 'auto'
          }}>
            Like the arcade game! Drop blocks to build the tower. Miss the stack and everyone drinks! 🍻
          </p>
        </div>

        {/* Game Canvas */}
        <div style={{
          position: 'relative',
          width: '100%',
          maxWidth: `${CANVAS_WIDTH}px`,
          margin: '0 auto',
          borderRadius: '15px',
          overflow: 'hidden',
          border: '3px solid #ff00ff',
          boxShadow: '0 0 40px rgba(255,0,255,0.4), inset 0 0 40px rgba(0,0,0,0.5)',
          background: '#0d0518',
        }}>
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
            }}
          />
        </div>

        {/* Controls */}
        <div style={{
          marginTop: '2rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem',
        }}>
          {gameState === 'canPlay' && (
            <>
              <button
                onClick={handleDrop}
                style={{
                  padding: '1.25rem 3rem',
                  fontSize: 'clamp(1.5rem, 5vw, 2rem)',
                  fontWeight: 'bold',
                  fontFamily: 'VT323, monospace',
                  background: 'linear-gradient(135deg, #ff00ff 0%, #00ffff 100%)',
                  border: 'none',
                  borderRadius: '15px',
                  color: '#1a0b2e',
                  cursor: 'pointer',
                  boxShadow: '0 0 40px rgba(255,0,255,0.6)',
                  textTransform: 'uppercase',
                  letterSpacing: '2px',
                  transition: 'transform 0.1s, box-shadow 0.1s',
                }}
                onMouseDown={(e) => {
                  e.currentTarget.style.transform = 'scale(0.95)';
                  e.currentTarget.style.boxShadow = '0 0 20px rgba(255,0,255,0.4)';
                }}
                onMouseUp={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = '0 0 40px rgba(255,0,255,0.6)';
                }}
                onTouchStart={(e) => {
                  e.currentTarget.style.transform = 'scale(0.95)';
                }}
                onTouchEnd={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                📦 DROP BLOCK!
              </button>
              
              <p style={{
                color: '#ff00ff',
                fontSize: '1rem',
                textAlign: 'center',
                fontFamily: 'VT323, monospace',
                maxWidth: '400px',
              }}>
                Tap when the block lines up with the tower below! Only the overlapping part stays.
              </p>
            </>
          )}

          {gameState === 'alreadyPlayed' && (
            <div style={{
              textAlign: 'center',
              padding: '1.5rem',
              background: 'rgba(0, 255, 0, 0.1)',
              borderRadius: '15px',
              border: '2px solid #00ff00',
            }}>
              <p style={{
                color: '#00ff00',
                fontSize: '1.5rem',
                fontWeight: 'bold',
                fontFamily: 'VT323, monospace',
                margin: '0 0 0.5rem 0',
              }}>
                ✅ You placed a block!
              </p>
              <p style={{
                color: '#fff',
                fontSize: '1rem',
                margin: '0 0 0.5rem 0',
              }}>
                Watch others build the tower. Want to add another block?
              </p>
              <p style={{
                color: '#ff00ff',
                fontSize: '1rem',
                margin: '0 0 1rem 0',
                fontWeight: 'bold',
                fontFamily: 'VT323, monospace',
              }}>
                🎯 Now open the Kill Word game!
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button
                  onClick={handlePlayAgain}
                  style={{
                    padding: '0.75rem 2rem',
                    fontSize: '1rem',
                    fontWeight: 'bold',
                    fontFamily: 'VT323, monospace',
                    background: 'linear-gradient(135deg, #ffd700, #ff8c00)',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#1a0b2e',
                    cursor: 'pointer',
                    boxShadow: '0 0 20px rgba(255,215,0,0.5)',
                  }}
                >
                  🎮 PLAY AGAIN
                </button>
                <a
                  href="/party"
                  style={{
                    padding: '0.75rem 2rem',
                    fontSize: '1rem',
                    fontWeight: 'bold',
                    fontFamily: 'VT323, monospace',
                    background: 'linear-gradient(135deg, #ff00ff, #00ffff)',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#1a0b2e',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 0 20px rgba(255,0,255,0.5)',
                  }}
                >
                  🎯 KILL WORD GAME
                </a>
              </div>
            </div>
          )}

          {gameState === 'dropping' && (
            <div style={{
              textAlign: 'center',
              padding: '1.5rem',
            }}>
              <p style={{
                color: '#ff00ff',
                fontSize: '1.5rem',
                fontWeight: 'bold',
                fontFamily: 'VT323, monospace',
                margin: 0,
              }}>
                📦 Dropping block...
              </p>
            </div>
          )}
        </div>

        {/* Tower Stats */}
        <div style={{
          marginTop: '2rem',
          display: 'flex',
          justifyContent: 'center',
          gap: '2rem',
          flexWrap: 'wrap',
        }}>
          <div style={{
            textAlign: 'center',
            padding: '1rem 2rem',
            background: 'rgba(255,0,255,0.1)',
            borderRadius: '10px',
            border: '1px solid rgba(255,0,255,0.3)',
          }}>
            <p style={{ color: '#ff00ff', fontSize: '0.9rem', margin: '0 0 0.25rem 0' }}>
              BLOCKS STACKED
            </p>
            <p style={{ color: '#fff', fontSize: '2rem', fontWeight: 'bold', margin: 0, fontFamily: 'VT323, monospace' }}>
              {towerBlocks.length}
            </p>
          </div>
          
          <div style={{
            textAlign: 'center',
            padding: '1rem 2rem',
            background: 'rgba(0,255,255,0.1)',
            borderRadius: '10px',
            border: '1px solid rgba(0,255,255,0.3)',
          }}>
            <p style={{ color: '#00ffff', fontSize: '0.9rem', margin: '0 0 0.25rem 0' }}>
              NEXT BLOCK WIDTH
            </p>
            <p style={{ color: '#fff', fontSize: '2rem', fontWeight: 'bold', margin: 0, fontFamily: 'VT323, monospace' }}>
              {Math.round(currentBlockWidthRef.current)}px
            </p>
          </div>
          
          <div style={{
            textAlign: 'center',
            padding: '1rem 2rem',
            background: 'rgba(255,255,0,0.1)',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,0,0.3)',
          }}>
            <p style={{ color: '#ffff00', fontSize: '0.9rem', margin: '0 0 0.25rem 0' }}>
              SESSION
            </p>
            <p style={{ color: '#fff', fontSize: '2rem', fontWeight: 'bold', margin: 0, fontFamily: 'VT323, monospace' }}>
              #{sessionId}
            </p>
          </div>
        </div>
      </div>

      {/* Game Over Modal */}
      {gameState === 'gameOver' && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.92)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 3000,
          padding: '2rem',
        }}>
          <h2 style={{
            fontFamily: 'VT323, monospace',
            fontSize: 'clamp(2.5rem, 10vw, 4rem)',
            color: '#ff0066',
            margin: '0 0 1rem 0',
            textShadow: '0 0 30px #ff0066',
            textAlign: 'center',
          }}>
            💥 TOWER COLLAPSED!
          </h2>
          
          {missedBy && (
            <p style={{
              fontSize: '1.5rem',
              color: '#fff',
              margin: '0 0 1rem 0',
              fontFamily: 'VT323, monospace',
            }}>
              {missedBy} missed the stack!
            </p>
          )}
          
          <div style={{ fontSize: 'clamp(3rem, 10vw, 5rem)', margin: '1rem 0' }}>🍻</div>

          <p style={{ 
            fontSize: 'clamp(1.5rem, 5vw, 2rem)', 
            color: '#00ffff', 
            margin: '0 0 0.5rem 0',
            fontFamily: 'VT323, monospace',
            textAlign: 'center',
          }}>
            Everyone take a drink!
          </p>
          
          <p style={{ 
            fontSize: '1.1rem', 
            color: 'rgba(255,255,255,0.7)', 
            margin: '0 0 2rem 0',
            textAlign: 'center',
            maxWidth: '400px'
          }}>
            The tower collapsed! A new session has started - everyone can play again!
          </p>

          <button
            onClick={handleContinue}
            style={{
              padding: '1rem 3rem',
              fontSize: '1.5rem',
              fontWeight: 'bold',
              fontFamily: 'VT323, monospace',
              background: 'linear-gradient(135deg, #ff00ff, #00ffff)',
              border: 'none',
              borderRadius: '15px',
              color: '#1a0b2e',
              cursor: 'pointer',
              boxShadow: '0 0 40px rgba(255,0,255,0.6)',
            }}
          >
            🎮 PLAY AGAIN
          </button>
        </div>
      )}
    </div>
  );
}
