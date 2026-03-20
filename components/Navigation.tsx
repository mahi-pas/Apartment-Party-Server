'use client';

import { useState, useEffect } from 'react';

export default function Navigation() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const linkStyle = (borderColor: string, bgColor: string) => ({
    padding: isMobile ? '0.75rem 1rem' : '0.5rem 1rem',
    background: bgColor,
    border: `1px solid ${borderColor}`,
    borderRadius: '8px',
    color: '#fff',
    textDecoration: 'none',
    fontSize: isMobile ? '1rem' : '0.9rem',
    display: 'block',
    transition: 'all 0.2s',
  });

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
  };

  const navLinks = [
    { href: '/party', label: '🏠 Hub', borderColor: '#ff00ff', bgColor: 'rgba(255,0,255,0.2)' },
    { href: '/party#killword', label: '💀 Kill Word', borderColor: '#ff0066', bgColor: 'rgba(255,0,100,0.2)' },
    { href: '/party#leaderboard', label: '🏆 Leaderboard', borderColor: '#00ffff', bgColor: 'rgba(0,255,255,0.2)' },
    { href: '/stacker', label: '📦 Stacker', borderColor: '#ffd700', bgColor: 'rgba(255,215,0,0.2)' },
  ];

  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      background: 'rgba(26, 11, 46, 0.95)',
      backdropFilter: 'blur(10px)',
      padding: '1rem',
      borderBottom: '2px solid #ff00ff',
      zIndex: 1000,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    }}>
      <div style={{
        fontFamily: 'VT323, monospace',
        fontSize: '1.5rem',
        color: '#fff',
        textShadow: '0 0 10px #ff00ff',
      }}>
        🎉 PARTY CENTRAL
      </div>
      
      {isMobile ? (
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: mobileMenuOpen ? 'rgba(255,0,255,0.3)' : 'rgba(255,0,255,0.2)',
              border: '1px solid #ff00ff',
              borderRadius: '8px',
              padding: '0.5rem 1rem',
              fontSize: '1.5rem',
              color: '#fff',
              cursor: 'pointer',
              textShadow: '0 0 10px #ff00ff',
            }}
          >
            ☰
          </button>
          
          {mobileMenuOpen && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 0.5rem)',
              right: 0,
              background: 'rgba(26, 11, 46, 0.98)',
              backdropFilter: 'blur(10px)',
              border: '2px solid #ff00ff',
              borderRadius: '12px',
              padding: '0.75rem',
              minWidth: '180px',
              boxShadow: '0 0 30px rgba(255,0,255,0.4)',
              zIndex: 1001,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}>
              {navLinks.map((link) => (
                <a 
                  key={link.href}
                  href={link.href} 
                  onClick={handleLinkClick} 
                  style={linkStyle(link.borderColor, link.bgColor)}
                >
                  {link.label}
                </a>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div style={{
          display: 'flex',
          gap: '1rem',
        }}>
          {navLinks.map((link) => (
            <a 
              key={link.href}
              href={link.href}
              style={{
                padding: '0.5rem 1rem',
                background: link.bgColor,
                border: `1px solid ${link.borderColor}`,
                borderRadius: '8px',
                color: '#fff',
                textDecoration: 'none',
                fontSize: '0.9rem',
              }}
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
}
