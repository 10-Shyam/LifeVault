'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Logo } from './Logo';
import { LogOut, User, ShieldAlert, Menu, X } from 'lucide-react';

export const Navbar: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (e) {
      setUser(null);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [pathname]);

  // Close menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' })
      });
      if (res.ok) {
        setUser(null);
        router.push('/');
        router.refresh();
      }
    } catch (e) {
      console.error('Logout failed:', e);
    }
  };

  const isEmergencyPage = pathname?.startsWith('/emergency/');

  return (
    <nav className="nav-header">
      <div className="container nav-container">
        <Link href="/" className="logo-link">
          <Logo size={42} showText={true} />
        </Link>

        {!isEmergencyPage && (
          <>
            {/* Desktop menu */}
            <div className="nav-desktop" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <ul className="nav-menu" style={{ display: 'flex', gap: '20px' }}>
                <li><Link href="/" className="nav-item">Home</Link></li>
                {user?.role === 'patient' && (
                  <li><Link href="/dashboard" className="nav-item">My Vault</Link></li>
                )}
                {user?.role === 'doctor' && (
                  <li><Link href="/doctor" className="nav-item">Doctor Portal</Link></li>
                )}
              </ul>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {user ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', backgroundColor: 'var(--primary-light)', padding: '6px 10px', borderRadius: '4px', color: 'var(--primary-color)', fontWeight: '600' }}>
                      <User size={14} />
                      <span>{user.name.split(' ')[0]}</span>
                      <span style={{ fontSize: '9px', fontFamily: 'ui-monospace, monospace', backgroundColor: user.role === 'doctor' ? 'var(--secondary-color)' : 'var(--accent-color)', color: 'white', padding: '1px 4px', borderRadius: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {user.role}
                      </span>
                    </div>
                    <button onClick={handleLogout} className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '14px' }}>
                      <LogOut size={16} />
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login?tab=login" className="btn btn-outline" style={{ padding: '8px 18px', fontSize: '14px' }}>Login</Link>
                    <Link href="/login?tab=signup" className="btn btn-primary" style={{ padding: '8px 18px', fontSize: '14px', backgroundColor: 'var(--secondary-color)' }}>Register</Link>
                  </>
                )}
              </div>
            </div>

            {/* Mobile hamburger button */}
            <button
              className="nav-hamburger"
              onClick={() => setMenuOpen(o => !o)}
              aria-label="Toggle menu"
              style={{ display: 'none', background: 'none', border: 'none', cursor: 'pointer', padding: '6px', color: 'var(--text-primary)' }}
            >
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </>
        )}

        {isEmergencyPage && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--danger-color)', fontWeight: 'bold', fontSize: '14px' }}>
            <ShieldAlert size={18} />
            <span>SECURE EMERGENCY MODE</span>
          </div>
        )}
      </div>

      {/* Mobile dropdown menu */}
      {!isEmergencyPage && menuOpen && (
        <div className="nav-mobile-menu" style={{
          background: 'white',
          borderTop: '1px solid var(--border-color)',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxShadow: '0 8px 16px rgba(0,0,0,0.08)'
        }}>
          <Link href="/" className="nav-item" style={{ padding: '10px 0', borderBottom: '1px solid var(--border-color)', display: 'block' }}>Home</Link>
          {user?.role === 'patient' && (
            <Link href="/dashboard" className="nav-item" style={{ padding: '10px 0', borderBottom: '1px solid var(--border-color)', display: 'block' }}>My Vault</Link>
          )}
          {user?.role === 'doctor' && (
            <Link href="/doctor" className="nav-item" style={{ padding: '10px 0', borderBottom: '1px solid var(--border-color)', display: 'block' }}>Doctor Portal</Link>
          )}
          {user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '4px' }}>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Signed in as <strong>{user.name}</strong>
                <span style={{ marginLeft: '8px', fontSize: '9px', fontFamily: 'ui-monospace, monospace', backgroundColor: user.role === 'doctor' ? 'var(--secondary-color)' : 'var(--accent-color)', color: 'white', padding: '2px 6px', borderRadius: '2px', textTransform: 'uppercase' }}>{user.role}</span>
              </div>
              <button onClick={handleLogout} className="btn btn-outline" style={{ width: '100%' }}>
                <LogOut size={16} /> Logout
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '4px' }}>
              <Link href="/login?tab=login" className="btn btn-outline" style={{ width: '100%', textAlign: 'center' }}>Login</Link>
              <Link href="/login?tab=signup" className="btn btn-primary" style={{ width: '100%', textAlign: 'center', backgroundColor: 'var(--secondary-color)' }}>Register</Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};
