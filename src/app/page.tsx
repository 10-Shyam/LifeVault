'use client';

import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { 
  ShieldCheck, 
  QrCode, 
  Eye, 
  ShieldAlert, 
  ChevronRight,
  Stethoscope,
  Lock
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      
      {/* 1. Hero Section */}
      <section className="hero" style={{ padding: '80px 0 60px 0' }}>
        <div className="container hero-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'clamp(24px, 5vw, 48px)', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div 
              style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '8px', 
                backgroundColor: 'var(--secondary-light)', 
                color: 'var(--secondary-color)', 
                padding: '4px 10px', 
                borderRadius: '4px',
                fontSize: '12px',
                fontFamily: 'ui-monospace, monospace',
                fontWeight: '600',
                width: 'fit-content',
                letterSpacing: '0.5px'
              }}
            >
              <ShieldCheck size={14} />
              <span>EMERGENCY HEALTH ID SYSTEM</span>
            </div>
            
            <h1 className="hero-title" style={{ fontSize: 'clamp(28px, 6vw, 48px)', lineHeight: '1.1', fontWeight: 700, letterSpacing: '-0.04em' }}>
              Your health record,<br />
              ready in an emergency.
            </h1>
            
            <p className="hero-tagline" style={{ color: 'var(--text-secondary)', fontSize: '16px', lineHeight: '1.6', maxWidth: '520px' }}>
              LifeVault stores your medical details safely behind a printable emergency card. Doctors and first responders scan your card to instantly access your vital health information when you need it most.
            </p>
            
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link href="/login?tab=signup&role=patient&hideRole=true" className="btn btn-primary" style={{ padding: '12px 24px', borderRadius: '6px' }}>
                Register Vault <ChevronRight size={16} />
              </Link>
              <Link href="/doctor" className="btn btn-outline" style={{ padding: '12px 24px', borderRadius: '6px' }}>
                <Stethoscope size={16} /> Provider Portal
              </Link>
            </div>
          </div>

          {/* Clean Mockup */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', width: '100%' }}>
            
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              width: '100%'
            }}>
              
              {/* CARD 1: FRONT FACE */}
              <div 
                style={{ 
                  background: '#ffffff', 
                  borderRadius: '12px', 
                  color: '#1b294a', 
                  border: '1.5px solid #e2e8f0',
                  boxShadow: 'var(--shadow-md)',
                  position: 'relative',
                  overflow: 'hidden',
                  width: 'min(320px, 90vw)',
                  height: 'auto',
                  aspectRatio: '1.6',
                  display: 'flex',
                  boxSizing: 'border-box'
                }}
              >
                {/* Right side arc pill */}
                <div style={{ position: 'absolute', top: '70px', right: '-12px', width: '24px', height: '60px', backgroundColor: '#139499', borderRadius: '12px' }} />
                
                {/* Bottom strip */}
                <div style={{ position: 'absolute', bottom: 0, left: 0, width: '110px', height: '20px', backgroundColor: '#139499', clipPath: 'polygon(0 0, 110px 0, 104px 100%, 0 100%)', display: 'flex', alignItems: 'center', paddingLeft: '12px', zIndex: 2 }}>
                  <span style={{ color: 'white', fontSize: '6px', fontFamily: 'ui-monospace, monospace', letterSpacing: '0.5px' }}>lifevault.com</span>
                </div>
                <div style={{ position: 'absolute', bottom: 0, left: '102px', width: 'calc(100% - 102px)', height: '20px', backgroundColor: '#1b294a', zIndex: 1 }} />

                {/* Left col */}
                <div style={{ width: '105px', display: 'flex', flexDirection: 'column', alignItems: 'center', borderRight: '1px dotted #cbd5e1', padding: '14px 8px 24px 8px', boxSizing: 'border-box' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px', alignSelf: 'flex-start' }}>
                    <div style={{ display: 'flex', width: '12px', height: '12px', position: 'relative' }}>
                      <div style={{ position: 'absolute', left: '4.5px', top: 0, width: '3px', height: '12px', border: '0.8px solid #139499', borderRadius: '1px' }} />
                      <div style={{ position: 'absolute', left: 0, top: '4.5px', width: '12px', height: '3px', border: '0.8px solid #139499', borderRadius: '1px' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                      <span style={{ fontSize: '9px', fontWeight: '800', color: '#1b294a', lineHeight: '1' }}>LifeVault</span>
                      <span style={{ fontSize: '4.5px', fontWeight: 'bold', color: '#139499', letterSpacing: '0.3px', marginTop: '1px' }}>SECURE ID</span>
                    </div>
                  </div>
                  
                  <div style={{ backgroundColor: '#f1f5f9', padding: '4px', borderRadius: '4px', marginTop: '16px' }}>
                    <QrCode size={46} color="#1b294a" />
                  </div>
                  <span style={{ fontSize: '5px', color: '#139499', fontWeight: 'bold', marginTop: '6px', letterSpacing: '0.3px' }}>SCAN IN EMERGENCY</span>
                </div>

                {/* Right col */}
                <div style={{ flex: 1, padding: '14px 10px 24px 12px', display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left', boxSizing: 'border-box' }}>
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#1b294a', margin: 0, letterSpacing: '-0.02em' }}>ALEXANDER MERCER</h3>
                    <span style={{ fontSize: '6.5px', fontWeight: 'bold', color: '#139499', fontFamily: 'ui-monospace, monospace' }}>EMERGENCY ID: LV-598-8421</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '2px' }}>
                    {/* Row 1 (Phone) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: '#139499', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <svg viewBox="0 0 24 24" width="8" height="8" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: '6px', fontWeight: 'bold', color: '#1b294a', lineHeight: '1.1' }}>primary: +1 (555) 0199</div>
                        <div style={{ fontSize: '5px', color: '#64748b', marginTop: '1px' }}>backup: +1 (555) 0142</div>
                      </div>
                    </div>

                    {/* Row 2 (Address) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: '#139499', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <svg viewBox="0 0 24 24" width="8" height="8" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                          <circle cx="12" cy="10" r="3"/>
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: '6px', fontWeight: 'bold', color: '#1b294a', lineHeight: '1.1' }}>742 Evergreen Terrace</div>
                        <div style={{ fontSize: '5px', color: '#64748b', marginTop: '1px' }}>Springfield, USA</div>
                      </div>
                    </div>

                    {/* Row 3 (Status) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: '#139499', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <svg viewBox="0 0 24 24" width="8" height="8" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                          <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: '6px', fontWeight: 'bold', color: '#1b294a', lineHeight: '1.1' }}>Patient ID: LV-598-8421</div>
                        <div style={{ fontSize: '5px', color: '#64748b', marginTop: '1px' }}>Clinical Status: Active</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Record notice */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>
              <div style={{ background: 'var(--primary-light)', color: 'var(--primary-color)', borderRadius: '4px', padding: '6px', display: 'flex', alignItems: 'center' }}>
                <Lock size={14} />
              </div>
              <span style={{ lineHeight: '1.4' }}>Profiles remain locked under secure cryptographic state until active provider authorization.</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Core Pillars Section */}
      <section style={{ padding: '60px 0 80px 0', borderTop: '1px solid var(--border-color)', backgroundColor: '#ffffff' }} id="features">
        <div className="container">
          <div className="features-header">
            <h2 style={{ fontSize: '28px', fontWeight: 600, letterSpacing: '-0.03em', marginBottom: '12px' }}>How It Works</h2>
            <p style={{ color: 'var(--text-light)', fontSize: '14px', lineHeight: '1.6' }}>
              Designed to get the right information to the right people, quickly and safely.
            </p>
          </div>

          <div className="features-grid">
            {/* Pillar 1 */}
            <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px', borderRadius: '6px' }}>
              <div style={{ background: 'var(--primary-light)', color: 'var(--primary-color)', width: '36px', height: '36px', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <QrCode size={18} />
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Scan the Emergency Card</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.6' }}>
                Doctors and first responders scan your physical QR card to instantly open your medical record. No typing, no delays.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px', borderRadius: '6px' }}>
              <div style={{ background: 'var(--secondary-light)', color: 'var(--secondary-color)', width: '36px', height: '36px', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldAlert size={18} />
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Locked Until Verified</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.6' }}>
                Your blood type, conditions, and medications stay hidden until a verified doctor logs in or you unlock it yourself with your account.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px', borderRadius: '6px' }}>
              <div style={{ background: 'var(--accent-light)', color: 'var(--accent-color)', width: '36px', height: '36px', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Eye size={18} />
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>See Who Accessed Your Record</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.6' }}>
                Every time a doctor views your record, it is logged with their name, time, and reason. You can review this history anytime from your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
