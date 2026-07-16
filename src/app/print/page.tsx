'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Lock, Printer } from 'lucide-react';

export default function PrintCardPage() {
  const [user, setUser] = useState<any>(null);
  const [vault, setVault] = useState<any>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const authRes = await fetch('/api/auth', { cache: 'no-store' });
        if (!authRes.ok) {
          window.close();
          return;
        }
        const authData = await authRes.json();
        setUser(authData.user);

        const patientRes = await fetch('/api/patient', { cache: 'no-store' });
        if (patientRes.ok) {
          const patientData = await patientRes.json();
          setVault(patientData.vault);
          
          // Fetch tunnel URL to encode proper URL
          const tunnelRes = await fetch('/api/tunnel-url?t=' + Date.now(), { cache: 'no-store' });
          let url = window.location.origin;
          if (tunnelRes.ok) {
            const tunnelData = await tunnelRes.json();
            if (tunnelData.url) {
              url = tunnelData.url;
            }
          }
          
          const qrData = `${url}/emergency/${authData.user.id}`;
          const qrUrl = await QRCode.toDataURL(qrData, { margin: 1, width: 250 });
          setQrCodeUrl(qrUrl);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (!loading && user && vault && qrCodeUrl) {
      // Auto trigger print after a brief delay for assets to load
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [loading, user, vault, qrCodeUrl]);

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', backgroundColor: '#f8fafc' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '32px', height: '32px', border: '3px solid var(--border-color)', borderTopColor: 'var(--primary-color)', borderRadius: '50%', animation: 'dash 1.5s linear infinite', margin: '0 auto 12px auto' }} />
          <p style={{ color: 'var(--text-light)', fontSize: '14px' }}>Preparing Emergency QR Card...</p>
        </div>
      </div>
    );
  }

  if (!user || !vault) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
        <p>Error: Could not load data. Please log in.</p>
      </div>
    );
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: '#f8fafc',
      fontFamily: 'var(--font-sans)',
      padding: '20px'
    }}>
      {/* Print Controls (Hidden during print) */}
      <div className="no-print" style={{ 
        display: 'flex', 
        gap: '12px', 
        marginBottom: '30px', 
        alignItems: 'center' 
      }}>
        <button 
          onClick={() => window.close()} 
          style={{ 
            padding: '10px 20px', 
            borderRadius: '8px', 
            border: '1px solid #cbd5e1', 
            backgroundColor: 'white', 
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600'
          }}
        >
          Close Tab
        </button>
        <button 
          onClick={() => window.print()} 
          style={{ 
            padding: '10px 20px', 
            borderRadius: '8px', 
            border: 'none', 
            backgroundColor: '#4f46e5', 
            color: 'white',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Printer size={16} /> Print Card
        </button>
      </div>

      {/* Credit-Card Wallet Card */}
      <div className="print-area" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
        
        {/* 1. FRONT SIDE */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Card Face (Front Side)</span>
          <div className="wallet-card-print" style={{ 
            width: '3.375in', 
            height: '2.125in', 
            borderRadius: '10px', 
            backgroundColor: '#ffffff', 
            color: '#1b294a',
            border: '1.5px solid #e2e8f0', 
            padding: '0', 
            boxSizing: 'border-box',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Front: Right side rounded teal tab accent */}
            <div style={{
              position: 'absolute',
              top: '35px',
              right: 0,
              width: '8px',
              height: '45px',
              backgroundColor: '#139499',
              borderTopLeftRadius: '8px',
              borderBottomLeftRadius: '8px',
              zIndex: 5
            }} />

            {/* Front: Bottom strips */}
            {/* Left strip: Teal */}
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              width: '155px',
              height: '26px',
              backgroundColor: '#139499',
              clipPath: 'polygon(0 0, 155px 0, 147px 100%, 0 100%)',
              zIndex: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <span style={{ color: '#ffffff', fontSize: '7px', fontWeight: 'bold' }}>lifevault.com</span>
            </div>

            {/* Right strip: Navy */}
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: '147px',
              width: 'calc(3.375in - 147px)',
              height: '26px',
              backgroundColor: '#1b294a',
              clipPath: 'polygon(8px 0, 100% 0, 100% 100%, 0 100%)',
              zIndex: 3
            }} />

            {/* Content layer */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '3.375in',
              height: '2.125in',
              zIndex: 10,
              display: 'flex',
              boxSizing: 'border-box',
              flexDirection: 'row',
              padding: '16px 14px'
            }}>
              {/* Left Column Divider Dotted Line */}
              <div style={{
                position: 'absolute',
                left: '145px',
                top: '20px',
                bottom: '40px',
                borderLeft: '1px dotted #cbd5e1',
                zIndex: 2
              }} />

              {/* Left Column: Logo & QR Code */}
              <div style={{ width: '131px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                {/* Logo */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', width: '100%', justifyContent: 'flex-start' }}>
                  {/* Medical cross outline */}
                  <div style={{ display: 'flex', width: '22px', height: '22px', position: 'relative', flexShrink: 0 }}>
                    <div style={{ position: 'absolute', left: '7.5px', top: 0, width: '7px', height: '22px', border: '1.5px solid #139499', borderRadius: '3.5px', boxSizing: 'border-box' }} />
                    <div style={{ position: 'absolute', left: 0, top: '7.5px', width: '22px', height: '7px', border: '1.5px solid #139499', borderRadius: '3.5px', boxSizing: 'border-box' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#1b294a', lineHeight: 1 }}>LifeVault</span>
                    <span style={{ fontSize: '5.5px', color: '#139499', fontWeight: 'bold' }}>SECURE ID</span>
                  </div>
                </div>

                {/* QR Code container */}
                <div style={{
                  backgroundColor: '#f1f5f9',
                  padding: '4px',
                  borderRadius: '5px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px',
                  marginTop: '2px'
                }}>
                  {qrCodeUrl && <img src={qrCodeUrl} alt="QR Code" style={{ width: '48px', height: '48px', display: 'block' }} />}
                </div>
                <span style={{ fontSize: '5px', color: '#64748b', fontWeight: '800', marginTop: '-3px' }}>SCAN IN EMERGENCY</span>
              </div>

              {/* Right Column: Profile details */}
              <div style={{ flex: 1, paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '8px', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' }}>
                  <div style={{ fontSize: '15px', fontWeight: '800', color: '#1b294a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '130px' }}>
                    {user?.name.toUpperCase()}
                  </div>
                  <div style={{ fontSize: '7px', fontWeight: '800', color: '#139499' }}>
                    EMERGENCY ID: {user?.id.substring(4, 12).toUpperCase()}
                  </div>
                </div>

                {/* Contacts List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left' }}>
                  {/* Phone ICE */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ backgroundColor: '#139499', width: '10px', height: '10px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5.5px', color: 'white', flexShrink: 0 }}>📞</div>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span style={{ fontSize: '6.5px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100px', color: '#1b294a' }}>
                        {vault?.emergencyContacts.length > 0 ? `${vault.emergencyContacts[0].name}: ${vault.emergencyContacts[0].phone}` : 'No primary contact'}
                      </span>
                      <span style={{ fontSize: '5.5px', color: '#64748b' }}>
                        {vault?.emergencyContacts.length > 1 ? `${vault.emergencyContacts[1].name}: ${vault.emergencyContacts[1].phone}` : 'No secondary contact'}
                      </span>
                    </div>
                  </div>

                  {/* Address */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ backgroundColor: '#139499', width: '10px', height: '10px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5.5px', color: 'white', flexShrink: 0 }}>📍</div>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span style={{ fontSize: '6.5px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100px', color: '#1b294a' }}>
                        {vault?.address ? vault.address.split(',')[0].trim() : 'No address listed'}
                      </span>
                      <span style={{ fontSize: '5.5px', color: '#64748b' }}>
                        {vault?.address && vault.address.includes(',') ? vault.address.substring(vault.address.indexOf(',') + 1).trim() : 'city, country'}
                      </span>
                    </div>
                  </div>

                  {/* Patient ID */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ backgroundColor: '#139499', width: '10px', height: '10px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5.5px', color: 'white', flexShrink: 0 }}>🔒</div>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span style={{ fontSize: '6.5px', fontWeight: 'bold', color: '#1b294a' }}>
                        ID: {user?.id.substring(4, 12).toUpperCase()}
                      </span>
                      <span style={{ fontSize: '5.5px', color: '#64748b' }}>
                        Clinical Status: Active
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Folding / Cutting Guideline */}
        <div style={{ width: '3.375in', borderTop: '1px dashed #cbd5e1', margin: '4px 0' }} />

        {/* 2. BACK SIDE */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Card Face (Back Side)</span>
          <div className="wallet-card-print" style={{ 
            width: '3.375in', 
            height: '2.125in', 
            borderRadius: '10px', 
            backgroundColor: '#1b294a', 
            color: '#ffffff',
            border: '1.5px solid #1a233a', 
            padding: '0', 
            boxSizing: 'border-box',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Heartbeat pulse wave background line */}
            <div style={{
              position: 'absolute',
              bottom: '50px',
              left: 0,
              width: '100%',
              height: '3px',
              backgroundColor: '#139499',
              zIndex: 1
            }} />
            <svg style={{
              position: 'absolute',
              bottom: '22px',
              left: '20px',
              width: '80px',
              height: '60px',
              zIndex: 2
            }} viewBox="0 0 80 60">
              <path d="M0,30 L25,30 L35,10 L45,50 L55,0 L65,40 L75,25 L80,30" fill="none" stroke="#139499" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            {/* Content layer */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '3.375in',
              height: '2.125in',
              zIndex: 10,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '8px',
              boxSizing: 'border-box'
            }}>
              {/* logo */}
              <div style={{ display: 'flex', width: '30px', height: '30px', position: 'relative' }}>
                <div style={{ position: 'absolute', left: '10px', top: 0, width: '10px', height: '30px', border: '2.5px solid #139499', borderRadius: '5px', boxSizing: 'border-box' }} />
                <div style={{ position: 'absolute', left: 0, top: '10px', width: '30px', height: '10px', border: '2.5px solid #139499', borderRadius: '5px', boxSizing: 'border-box' }} />
              </div>

              {/* Brand name */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: '22px', fontWeight: '800', color: '#ffffff', lineHeight: 1.1 }}>LifeVault</span>
                <span style={{ fontSize: '7px', color: '#8ba3a3', fontWeight: 'bold', letterSpacing: '0.5px', marginTop: '2px' }}>SECURE EMERGENCY ID</span>
              </div>
            </div>
          </div>
        </div>
       </div>
      </div>
  );
}
