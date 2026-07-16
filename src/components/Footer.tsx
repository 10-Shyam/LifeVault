import React from 'react';
import { Logo } from './Logo';
import { ShieldCheck, HeartPulse, Clock, FileLock2 } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="footer-bar">
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '40px' }}>
          
          {/* Logo & Tagline */}
          <div style={{ maxWidth: '350px' }}>
            <Logo size={28} showText={true} whiteText={true} />
            <p style={{ marginTop: '12px', color: 'rgba(255, 255, 255, 0.75)', fontSize: '13px', lineHeight: '1.6' }}>
              Your personal emergency health record, always ready when it matters most.
            </p>
            <p style={{ marginTop: '8px', color: 'var(--secondary-color)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'ui-monospace, monospace' }}>
              SECURE EMERGENCY VAULT SYSTEM
            </p>
          </div>

          {/* Quick Pillars */}
          <div style={{ display: 'flex', gap: '40px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h4 style={{ color: 'white', fontSize: '14px', fontWeight: '600' }}>Features</h4>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: 'rgba(255,255,255,0.7)' }}>
                <li>Emergency QR Card Scan</li>
                <li>Activity Access Logs</li>
                <li>Printable Emergency Cards</li>
              </ul>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h4 style={{ color: 'white', fontSize: '15px', fontWeight: '600' }}>Privacy & Security</h4>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: 'rgba(255,255,255,0.7)' }}>
                <li>Your records are kept private</li>
                <li>All access is tracked and logged</li>
                <li>Only verified users can view records</li>
              </ul>
            </div>
          </div>
        </div>

        <hr style={{ border: 'none', borderBottom: '1px solid rgba(255,255,255,0.1)' }} />

        <div className="footer-container" style={{ padding: '0', fontSize: '13px', color: 'rgba(255, 255, 255, 0.6)' }}>
          <div>
            &copy; {new Date().getFullYear()} <strong>LifeVault</strong>. All rights reserved.
          </div>
          <div style={{ display: 'flex', gap: '20px' }}>
            <a href="#" style={{ hover: { color: 'white' } }}>Privacy Policy</a>
            <a href="#" style={{ hover: { color: 'white' } }}>Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
