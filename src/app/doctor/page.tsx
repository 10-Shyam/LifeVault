'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { 
  Search, 
  Stethoscope, 
  Clock, 
  User, 
  CheckCircle,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  QrCode,
  Camera,
  X
} from 'lucide-react';

export default function DoctorDashboard() {
  const router = useRouter();
  const [doctor, setDoctor] = useState<any>(null);
  const [patientIdInput, setPatientIdInput] = useState('');
  const [recentAudits, setRecentAudits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isPatientUser, setIsPatientUser] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startScanner = async () => {
    setIsScanning(true);
    setCameraError(null);
    // Wait a brief tick for the modal/video DOM elements to mount
    setTimeout(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' } 
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.error("Play error:", e));
        }
      } catch (err: any) {
        console.warn("Camera access error:", err);
        setCameraError(err.message || "No camera device found or permission denied.");
      }
    }, 100);
  };

  const stopScanner = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
    setCameraError(null);
  };

  const fetchDoctorData = async () => {
    try {
      setLoading(true);
      const authRes = await fetch('/api/auth');
      if (!authRes.ok) {
        router.push('/login?role=doctor&hideRole=true');
        return;
      }
      const authData = await authRes.json();
      if (authData.user.role !== 'doctor') {
        setIsPatientUser(true);
        setLoading(false);
        return;
      }
      setDoctor(authData.user);

      // Fetch all access audits to find what patients this doctor accessed
      const res = await fetch('/api/patient/audit', { cache: 'no-store' });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutAndRedirect = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' })
      });
      if (res.ok) {
        router.refresh();
        router.push('/login?role=doctor&hideRole=true');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorData();
  }, []);

  const handleSearchPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientIdInput.trim()) return;
    router.push(`/emergency/${patientIdInput.trim()}`);
  };

  if (loading) {
    return (
      <div style={{ height: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
        <div style={{ width: '48px', height: '48px', border: '4px solid var(--border-color)', borderTopColor: 'var(--secondary-color)', borderRadius: '50%', animation: 'dash 1.5s linear infinite' }} />
        <p style={{ color: 'var(--text-light)', fontSize: '15px' }}>Loading Doctor Portal...</p>
      </div>
    );
  }

  if (isPatientUser) {
    return (
      <div className="container" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
        <div className="glass-card" style={{ maxWidth: '440px', width: '100%', padding: '36px', textAlign: 'center', borderRadius: '6px', backgroundColor: '#ffffff' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', borderRadius: '4px', backgroundColor: 'var(--danger-light)', color: 'var(--danger-color)', marginBottom: '20px' }}>
            <ShieldAlert size={22} />
          </div>
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', letterSpacing: '-0.02em' }}>Restricted Portal Access</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '24px' }}>
            You are signed in under a Patient account. Access to the clinical provider workspace is restricted to authorized medical practitioners.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button 
              onClick={handleLogoutAndRedirect} 
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              Sign Out & Switch Account
            </button>
            <button 
              onClick={() => router.push('/dashboard')} 
              className="btn btn-outline"
              style={{ width: '100%' }}
            >
              Go to Patient Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '40px 24px' }}>
      
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--secondary-light)', color: 'var(--secondary-color)', padding: '4px 10px', borderRadius: '4px', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: '600', marginBottom: '16px', letterSpacing: '0.5px' }}>
          <Stethoscope size={14} />
          <span>AUTHORIZED PROVIDER PORTAL</span>
        </div>
        <h1 style={{ fontSize: '28px', color: 'var(--primary-color)', fontWeight: 700, letterSpacing: '-0.03em' }}>Provider Workspace</h1>
        <p style={{ color: 'var(--text-light)', fontSize: '14px', marginTop: '6px' }}>
          Authenticated as <strong>Dr. {doctor?.name}</strong> (NPI/License: <code>{doctor?.doctorLicense}</code>). Query medical records by Patient ID or run emergency card scans.
        </p>
      </div>

      <div className="doctor-grid">
        
        {/* Left Side: Search & Scanner */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Patient Access Search Card */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Search size={16} color="var(--primary-color)" />
                <span>Query Patient Vault</span>
              </h3>
              <button 
                type="button"
                onClick={startScanner}
                className="btn btn-outline"
                style={{ padding: '6px 12px', fontSize: '12px', borderColor: 'var(--secondary-color)', color: 'var(--secondary-color)', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Camera size={14} /> Scan QR Card
              </button>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Input the unique patient identifier displayed on the physical emergency card to fetch record states.
            </p>

            <form onSubmit={handleSearchPatient} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input 
                type="text" 
                value={patientIdInput}
                onChange={(e) => setPatientIdInput(e.target.value)}
                placeholder="e.g. usr_sim_alex"
                className="form-input"
                style={{ flex: 1, fontFamily: 'ui-monospace, monospace' }}
                required
              />
              <button type="submit" className="btn btn-secondary" style={{ padding: '10px 18px' }}>
                Fetch Record <ChevronRight size={16} />
              </button>
            </form>
          </div>


        </div>

        {/* Right Side: Security & Guidelines */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Security Banner */}
          <div className="glass-card" style={{ padding: '24px', background: 'var(--primary-light)', border: '1px solid rgba(15, 76, 129, 0.1)' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <ShieldCheck size={24} color="var(--primary-color)" />
              <div>
                <strong style={{ fontSize: '15px', color: 'var(--primary-color)' }}>Security Auditing active</strong>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px', lineHeight: '1.5' }}>
                  All views of patient records must be initiated for emergency or direct care purposes. The system records your name and license credential automatically on the patient's vault audit trail.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Doctor Checklist */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>Clinical Guidelines</h3>
            <ul style={{ paddingLeft: '20px', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '10px', lineHeight: '1.4' }}>
              <li>Check public details first (like patient name and severe allergies) to assess immediate life-threatening risks.</li>
              <li>Unlock Level 2 access (blood group, organ donor status) and full medical history (medications, conditions, documents, address) only as needed for patient care.</li>
              <li>Remind the patient that every access, including emergency unlocks, is recorded in their vault's audit trail.</li>
              <li>Always remember to log out of the Doctor Portal when you are finished using the computer.</li>
            </ul>
          </div>
          
        </div>

      </div>

      {isScanning && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(2px)'
        }}>
          <div className="glass-card" style={{
            maxWidth: '440px',
            width: '90%',
            padding: '24px',
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <style>{`
              @keyframes scan-laser {
                0% { top: 0%; }
                50% { top: 100%; }
                100% { top: 0%; }
              }
            `}</style>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Camera size={18} color="var(--primary-color)" />
                <strong style={{ fontSize: '15px', color: 'var(--text-primary)' }}>Emergency QR Camera Scanner</strong>
              </div>
              <button 
                onClick={stopScanner}
                style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-light)', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            {cameraError ? (
              <div style={{
                width: '100%',
                height: '260px',
                backgroundColor: 'var(--bg-color)',
                border: '1.5px dashed var(--border-color)',
                borderRadius: '6px',
                padding: '16px 20px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: '10px'
              }}>
                <div style={{ color: 'var(--warning-color)' }}>
                  <AlertTriangle size={28} />
                </div>
                <div>
                  <strong style={{ fontSize: '13px', color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>Camera Device Not Detected</strong>
                  <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.5' }}>
                    We couldn't connect to your webcam. You can search by Patient ID directly, or choose a mock profile below to test the emergency scan redirect flow:
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '4px' }}>
                  <button 
                    onClick={() => { stopScanner(); router.push('/emergency/usr_sim_alex'); }}
                    className="btn btn-outline" 
                    style={{ fontSize: '11px', padding: '6px 12px', borderColor: 'var(--secondary-color)', color: 'var(--secondary-color)' }}
                  >
                    Alex Mercer
                  </button>
                  <button 
                    onClick={() => { stopScanner(); router.push('/emergency/usr_sim_sarah'); }}
                    className="btn btn-outline" 
                    style={{ fontSize: '11px', padding: '6px 12px', borderColor: 'var(--secondary-color)', color: 'var(--secondary-color)' }}
                  >
                    Sarah Connor
                  </button>
                  <button 
                    onClick={() => { stopScanner(); router.push('/emergency/usr_sim_john'); }}
                    className="btn btn-outline" 
                    style={{ fontSize: '11px', padding: '6px 12px', borderColor: 'var(--secondary-color)', color: 'var(--secondary-color)' }}
                  >
                    John Doe
                  </button>
                </div>
              </div>
            ) : (
              <div style={{
                width: '100%',
                height: '260px',
                backgroundColor: '#000000',
                borderRadius: '6px',
                overflow: 'hidden',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {/* Webcam stream */}
                <video 
                  ref={videoRef} 
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                  playsInline 
                  muted 
                />
                
                {/* Holographic green scanning reticle overlay */}
                <div style={{
                  position: 'absolute',
                  width: '180px',
                  height: '180px',
                  border: '2px solid #2ecc71',
                  borderRadius: '6px',
                  boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.4)',
                  pointerEvents: 'none',
                  boxSizing: 'border-box'
                }}>
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    width: '100%',
                    height: '2px',
                    backgroundColor: '#2ecc71',
                    boxShadow: '0 0 8px #2ecc71',
                    animation: 'scan-laser 2.5s linear infinite'
                  }} />
                </div>
              </div>
            )}

            <div style={{ textAlign: 'center' }}>
              {!cameraError && (
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0' }}>
                  Align the physical card's QR code within the frame to scan.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
