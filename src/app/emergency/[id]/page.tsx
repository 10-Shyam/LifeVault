'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { 
  ShieldAlert, 
  User, 
  Heart, 
  Phone, 
  Lock, 
  Unlock, 
  FileText, 
  Stethoscope, 
  CheckCircle,
  Activity,
  Plus
} from 'lucide-react';

function formatBloodType(bloodType: string | undefined | null): string {
  if (!bloodType) return '—';
  const clean = bloodType.trim();
  const mapping: { [key: string]: string } = {
    'A-Positive': 'A+',
    'A-Negative': 'A-',
    'B-Positive': 'B+',
    'B-Negative': 'B-',
    'AB-Positive': 'AB+',
    'AB-Negative': 'AB-',
    'O-Positive': 'O+',
    'O-Negative': 'O-',
    'A Positive': 'A+',
    'A Negative': 'A-',
    'B Positive': 'B+',
    'B Negative': 'B-',
    'AB Positive': 'AB+',
    'AB Negative': 'AB-',
    'O Positive': 'O+',
    'O Negative': 'O-',
  };
  return mapping[clean] || clean.replace(/-Positive/gi, '+').replace(/-Negative/gi, '-');
}

export default function EmergencyPage() {
  const params = useParams();
  const patientId = params.id as string;
  const router = useRouter();

  // Data states
  const [patientName, setPatientName] = useState('');
  const [level1Data, setLevel1Data] = useState<any>(null);
  const [level2Data, setLevel2Data] = useState<any>(null); // Full vault returned after unlock
  
  // Auth details if a doctor is currently logged in
  const [loggedInDoctor, setLoggedInDoctor] = useState<any>(null);

  // Form states for unlock
  const [doctorName, setDoctorName] = useState('');
  const [doctorLicense, setDoctorLicense] = useState('');
  const [reason, setReason] = useState('Emergency Triage Treatment');

  // Patient inline login states
  const [patientEmail, setPatientEmail] = useState('');
  const [patientPassword, setPatientPassword] = useState('');
  const [patientAuthError, setPatientAuthError] = useState<string | null>(null);
  const [patientAuthLoading, setPatientAuthLoading] = useState(false);

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [scannerRole, setScannerRole] = useState<'doctor' | 'patient'>('doctor');

  // 1. Fetch public Level 1 details and check if doctor session is active
  const fetchEmergencyData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Check active session (to prefill doctor credentials)
      const authRes = await fetch('/api/auth');
      if (authRes.ok) {
        const authData = await authRes.json();
        if (authData.user && authData.user.role === 'doctor') {
          setLoggedInDoctor(authData.user);
          setDoctorName(authData.user.name);
          setDoctorLicense(authData.user.doctorLicense || '');
        }
      }

      // Fetch patient emergency medical profile
      const res = await fetch(`/api/emergency?patientId=${patientId}`);
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to retrieve medical ID. Check key link.');
        return;
      }

      const data = await res.json();
      setPatientName('🔒 Secure Medical Vault');
      setLevel1Data(data.profile);
      setLevel2Data(null);
      setUnlocked(false); // Force verification screen unconditionally on initial scan/load
    } catch (e) {
      setError('A connection timeout occurred. Ensure sandbox database is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmergencyData();
  }, [patientId]);

  // POST method for unlocking the detailed medical vault for Doctors
  const handleUnlockLevel2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorName || !doctorLicense) {
      alert('Please fill out Name and License details.');
      return;
    }
    try {
      setUnlocking(true);
      const res = await fetch('/api/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId,
          doctorName,
          doctorLicense,
          reason
        })
      });
      if (res.ok) {
        const data = await res.json();
        setPatientName(data.name);
        setLevel1Data(data.vault);
        setLevel2Data(data.vault);
        setUnlocked(true);
      } else {
        const data = await res.json();
        alert(data.error || 'Verification failed. Please check license credentials.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error during verification.');
    } finally {
      setUnlocking(false);
    }
  };

  // POST method for unlocking the medical vault for Patients
  const handlePatientUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPatientAuthError(null);
    setPatientAuthLoading(true);
    try {
      const res = await fetch('/api/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'patient',
          patientId,
          email: patientEmail,
          password: patientPassword
        })
      });
      if (res.ok) {
        const data = await res.json();
        setPatientName(data.name);
        setLevel1Data(data.vault);
        setLevel2Data(data.vault);
        setUnlocked(true);
      } else {
        const data = await res.json();
        setPatientAuthError(data.error || 'Authentication failed. Please check your credentials.');
      }
    } catch (err) {
      console.error(err);
      setPatientAuthError('Network error during authentication.');
    } finally {
      setPatientAuthLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ height: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
        <div style={{ width: '48px', height: '48px', border: '4px solid var(--border-color)', borderTopColor: 'var(--danger-color)', borderRadius: '50%', animation: 'dash 1.5s linear infinite' }} />
        <p style={{ color: 'var(--text-light)', fontSize: '15px' }}>Loading Emergency Medical Card...</p>
      </div>
    );
  }

  if (error && !level1Data) {
    return (
      <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
        <div className="glass-card" style={{ maxWidth: '500px', margin: '0 auto', padding: '40px', borderLeft: '5px solid var(--danger-color)' }}>
          <ShieldAlert size={48} color="var(--danger-color)" style={{ margin: '0 auto 20px auto' }} />
          <h2 style={{ fontSize: '24px', color: 'var(--primary-color)' }}>Emergency Scan Failed</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '12px', fontSize: '15px' }}>{error}</p>
          <button onClick={() => router.push('/')} className="btn btn-primary" style={{ marginTop: '24px' }}>Return to Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '30px 24px' }}>
      
      {/* Warning Banner at top */}
      <div 
        style={{ 
          backgroundColor: 'var(--danger-light)', 
          color: 'var(--danger-color)', 
          padding: '16px 20px', 
          borderRadius: '12px', 
          marginBottom: '30px', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '12px',
          borderLeft: '5px solid var(--danger-color)'
        }}
      >
        <ShieldAlert size={24} />
        <div style={{ fontSize: '14px', lineHeight: 1.4 }}>
          <strong>CRITICAL NOTICE:</strong> You are viewing a secure Emergency Medical Record. Under medical safety frameworks, all interactions, scans, and credential unlocks are logged in an immutable, legally binding audit trail.
        </div>
      </div>

      {/* Patient Header Block */}
      <div 
        className="glass-card" 
        style={{ 
          padding: '30px', 
          marginBottom: '30px',
          background: 'linear-gradient(135deg, #fef2f2 0%, #ffffff 100%)',
          border: '1.5px solid rgba(231, 76, 60, 0.15)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ background: 'var(--danger-color)', color: 'white', width: '56px', height: '56px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={28} />
            </div>
            <div>
              <h1 style={{ fontSize: '30px', color: 'var(--text-primary)' }}>{patientName}</h1>
              <span style={{ fontSize: '13px', color: 'var(--text-light)', display: 'block', marginTop: '2px' }}>
                LifeVault Emergency Key: <code>{patientId}</code>
              </span>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '16px' }}>
            <div style={{ backgroundColor: 'var(--card-solid)', padding: '10px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center', minWidth: '100px' }}>
              <span style={{ fontSize: '10px', color: 'var(--text-light)', display: 'block', fontWeight: 'bold' }}>BLOOD TYPE</span>
              <strong style={{ fontSize: unlocked ? '20px' : '15px', color: 'var(--danger-color)' }}>
                {unlocked ? formatBloodType(level2Data?.bloodType || level1Data?.bloodType) : '🔒 Locked'}
              </strong>
            </div>
            <div style={{ backgroundColor: 'var(--card-solid)', padding: '10px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center', minWidth: '100px' }}>
              <span style={{ fontSize: '10px', color: 'var(--text-light)', display: 'block', fontWeight: 'bold' }}>GENDER</span>
              <strong style={{ fontSize: unlocked ? '20px' : '15px', color: 'var(--primary-color)' }}>
                {unlocked ? (level2Data?.gender || level1Data?.gender || 'Unknown').toUpperCase() : '🔒 Locked'}
              </strong>
            </div>
            <div style={{ backgroundColor: 'var(--card-solid)', padding: '10px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center', minWidth: '100px' }}>
              <span style={{ fontSize: '10px', color: 'var(--text-light)', display: 'block', fontWeight: 'bold' }}>ORGAN DONOR</span>
              <strong style={{ fontSize: unlocked ? '20px' : '15px', color: 'var(--primary-color)' }}>
                {unlocked ? ((level2Data?.organDonor || level1Data?.organDonor) ? 'YES' : 'NO') : '🔒 Locked'}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: '30px', alignItems: 'start' }}>
        
        {/* Left column: Full patient medical profile */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Section 1: Critical Vitals & Immediate Info */}
          <div className="glass-card" style={{ padding: '30px', borderLeft: '5px solid var(--danger-color)' }}>
            <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <Activity size={20} color="var(--danger-color)" />
              <span>Critical Vitals & Core Stats</span>
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '24px' }}>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-light)', fontWeight: 'bold', textTransform: 'uppercase' }}>HEIGHT</span>
                <p style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '4px' }}>
                  {unlocked ? (level2Data?.height || '—') : '🔒 Locked (Verify Access)'}
                </p>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-light)', fontWeight: 'bold', textTransform: 'uppercase' }}>WEIGHT</span>
                <p style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '4px' }}>
                  {unlocked ? (level2Data?.weight || '—') : '🔒 Locked (Verify Access)'}
                </p>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-light)', fontWeight: 'bold', textTransform: 'uppercase' }}>GENDER</span>
                <p style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '4px' }}>
                  {unlocked ? (level2Data?.gender || '—') : '🔒 Locked (Verify Access)'}
                </p>
              </div>
            </div>

            {/* Severe Allergies */}
            <div style={{ marginBottom: '10px' }}>
              <h3 style={{ fontSize: '14px', color: 'var(--text-light)', marginBottom: '10px', fontWeight: '700', textTransform: 'uppercase' }}>Allergies & Sensitivities</h3>
              {!unlocked && !level1Data?.noKnownAllergies && (!level1Data?.allergies || level1Data.allergies.length === 0) ? (
                <div style={{ padding: '12px 16px', backgroundColor: 'var(--bg-color)', border: '1px dashed var(--border-color)', borderRadius: '8px', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🔒 Locked (Verify Access)</span>
                </div>
              ) : level1Data?.noKnownAllergies ? (
                <div style={{ padding: '12px 16px', backgroundColor: 'rgba(46, 204, 113, 0.08)', border: '1.5px solid #2ecc71', borderRadius: '8px', color: '#27ae60', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={18} color="#27ae60" />
                  <strong>No Known Allergies (NKA)</strong>
                </div>
              ) : level1Data?.allergies && level1Data.allergies.length === 0 ? (
                <p style={{ fontSize: '14px', color: 'var(--text-light)', fontStyle: 'italic' }}>No allergies reported.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {level1Data?.allergies?.map((allergy: any, index: number) => (
                    <div key={index} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', backgroundColor: 'var(--danger-light)', borderRadius: '8px', color: 'var(--danger-color)', borderLeft: '4px solid var(--danger-color)' }}>
                      <span><strong>{allergy.name}</strong> {allergy.notes && `— ${allergy.notes}`}</span>
                      <span style={{ fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>{allergy.severity} Allergy</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {!unlocked ? (
            /* Verification Screen Container */
            <div className="glass-card" style={{ padding: '30px', borderLeft: '5px solid var(--primary-color)' }}>
              <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                <Lock size={20} color="var(--primary-color)" />
                <span>Verify Access Identity</span>
              </h2>
              
              <div style={{ display: 'flex', borderBottom: '2px solid var(--border-color)', marginBottom: '24px' }}>
                <button 
                  onClick={() => setScannerRole('doctor')} 
                  style={{ 
                    flex: 1, 
                    padding: '12px', 
                    border: 'none', 
                    background: 'none', 
                    borderBottom: scannerRole === 'doctor' ? '3px solid var(--danger-color)' : 'none', 
                    color: scannerRole === 'doctor' ? 'var(--danger-color)' : 'var(--text-secondary)',
                    fontWeight: 'bold',
                    cursor: 'pointer' 
                  }}
                >
                  🩺 Medical Professional
                </button>
                <button 
                  onClick={() => setScannerRole('patient')} 
                  style={{ 
                    flex: 1, 
                    padding: '12px', 
                    border: 'none', 
                    background: 'none', 
                    borderBottom: scannerRole === 'patient' ? '3px solid var(--primary-color)' : 'none', 
                    color: scannerRole === 'patient' ? 'var(--primary-color)' : 'var(--text-secondary)',
                    fontWeight: 'bold',
                    cursor: 'pointer' 
                  }}
                >
                  👤 Patient (Self)
                </button>
              </div>

              {scannerRole === 'patient' ? (
                <form onSubmit={handlePatientUnlock} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {patientAuthError && (
                    <div style={{ padding: '10px 14px', backgroundColor: 'var(--danger-light)', color: 'var(--danger-color)', borderRadius: '8px', fontSize: '13px', border: '1px solid rgba(231,76,60,0.15)' }}>
                      ⚠️ {patientAuthError}
                    </div>
                  )}
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '6px' }}>PATIENT EMAIL ADDRESS</label>
                    <input 
                      type="email" 
                      required
                      placeholder="e.g. alex@lifevault.com"
                      value={patientEmail} 
                      onChange={(e) => setPatientEmail(e.target.value)}
                      style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1.5px solid var(--border-color)', fontSize: '14px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '6px' }}>LIFEVAULT PASSWORD</label>
                    <input 
                      type="password" 
                      required
                      placeholder="••••••••"
                      value={patientPassword} 
                      onChange={(e) => setPatientPassword(e.target.value)}
                      style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1.5px solid var(--border-color)', fontSize: '14px' }}
                    />
                  </div>
                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    disabled={patientAuthLoading}
                    style={{ width: '100%', padding: '14px', backgroundColor: 'var(--primary-color)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', marginTop: '10px' }}
                  >
                    <Unlock size={18} /> {patientAuthLoading ? 'Authenticating...' : 'Authenticate & Unlock'}
                  </button>
                </form>
              ) : (
                /* Doctor verification form */
                <div>
                  {loggedInDoctor ? (
                    <div>
                      <div style={{ backgroundColor: 'rgba(46,204,113,0.08)', border: '1px solid rgba(46,204,113,0.25)', borderRadius: '10px', padding: '16px', marginBottom: '20px' }}>
                        <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-primary)' }}>
                          ✅ Active Doctor Session: <strong>{loggedInDoctor.name}</strong> (License: <code>{loggedInDoctor.doctorLicense}</code>)
                        </p>
                      </div>
                      <form onSubmit={handleUnlockLevel2}>
                        <div style={{ marginBottom: '16px' }}>
                          <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '6px' }}>REASON FOR RECORD ACCESS</label>
                          <select 
                            value={reason} 
                            onChange={(e) => setReason(e.target.value)}
                            style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1.5px solid var(--border-color)', fontSize: '14px' }}
                          >
                            <option value="Emergency Triage Treatment">Emergency Triage Treatment</option>
                            <option value="Routine Clinical Consultation">Routine Clinical Consultation</option>
                            <option value="Record Compliance Audit">Record Compliance Audit</option>
                            <option value="Other Legitimate Medical Access">Other Legitimate Medical Access</option>
                          </select>
                        </div>
                        <button 
                          type="submit" 
                          className="btn btn-primary" 
                          disabled={unlocking}
                          style={{ width: '100%', padding: '14px', backgroundColor: 'var(--danger-color)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
                        >
                          <Unlock size={18} /> {unlocking ? 'Verifying...' : 'Access Medical Record'}
                        </button>
                      </form>
                    </div>
                  ) : (
                    <form onSubmit={handleUnlockLevel2}>
                      <div style={{ marginBottom: '16px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '6px' }}>DOCTOR / RESPONDER FULL NAME</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. Dr. Jane Smith"
                          value={doctorName} 
                          onChange={(e) => setDoctorName(e.target.value)}
                          style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1.5px solid var(--border-color)', fontSize: '14px' }}
                        />
                      </div>
                      <div style={{ marginBottom: '16px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '6px' }}>MEDICAL LICENSE / NPI NUMBER</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. NPI-194827"
                          value={doctorLicense} 
                          onChange={(e) => setDoctorLicense(e.target.value)}
                          style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1.5px solid var(--border-color)', fontSize: '14px' }}
                        />
                      </div>
                      <div style={{ marginBottom: '16px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '6px' }}>REASON FOR RECORD ACCESS</label>
                        <select 
                          value={reason} 
                          onChange={(e) => setReason(e.target.value)}
                          style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1.5px solid var(--border-color)', fontSize: '14px' }}
                        >
                          <option value="Emergency Triage Treatment">Emergency Triage Treatment</option>
                          <option value="Routine Clinical Consultation">Routine Clinical Consultation</option>
                          <option value="Record Compliance Audit">Record Compliance Audit</option>
                          <option value="Other Legitimate Medical Access">Other Legitimate Medical Access</option>
                        </select>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', marginBottom: '20px' }}>
                        <input type="checkbox" required id="consent-check" style={{ marginTop: '3px' }} />
                        <label htmlFor="consent-check" style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                          I certify under penalty of medical safety laws that I am a licensed healthcare professional accessing this emergency medical vault for patient care.
                        </label>
                      </div>
                      <button 
                        type="submit" 
                        className="btn btn-primary" 
                        disabled={unlocking}
                        style={{ width: '100%', padding: '14px', backgroundColor: 'var(--danger-color)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
                      >
                        <Unlock size={18} /> {unlocking ? 'Verifying...' : 'Access Medical Record'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Detailed Sections (Conditions, Medications, Reports) only render when unlocked */
            <>
              {/* Section 2: Diagnosed Conditions */}
              <div className="glass-card" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                  <Stethoscope size={20} color="var(--primary-color)" />
                  <span>Medical Conditions & Diagnoses</span>
                </h2>
                
                {level2Data?.noKnownConditions ? (
                  <div style={{ padding: '12px 16px', backgroundColor: 'rgba(46, 204, 113, 0.08)', border: '1.5px solid #2ecc71', borderRadius: '8px', color: '#27ae60', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CheckCircle size={18} color="#27ae60" />
                    <strong>No Known Medical Conditions</strong>
                  </div>
                ) : level2Data?.conditions && level2Data.conditions.length === 0 ? (
                  <p style={{ fontSize: '14px', color: 'var(--text-light)', fontStyle: 'italic' }}>No medical conditions registered.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {level2Data?.conditions?.map((c: any, i: number) => (
                      <div key={i} style={{ padding: '12px 16px', backgroundColor: 'var(--bg-color)', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span><strong style={{ color: 'var(--text-primary)' }}>{c.name}</strong></span>
                        <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                          Diagnosed: {c.dateDiagnosed} | <span className={`badge badge-${c.status.toLowerCase()}`}>{c.status}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 3: Active Medications */}
              <div className="glass-card" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                  <Heart size={20} color="var(--primary-color)" />
                  <span>Active Medications & Dosage</span>
                </h2>

                {level2Data?.noKnownMedications ? (
                  <div style={{ padding: '12px 16px', backgroundColor: 'rgba(46, 204, 113, 0.08)', border: '1.5px solid #2ecc71', borderRadius: '8px', color: '#27ae60', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CheckCircle size={18} color="#27ae60" />
                    <strong>No Known Medications</strong>
                  </div>
                ) : level2Data?.medications && level2Data.medications.length === 0 ? (
                  <p style={{ fontSize: '14px', color: 'var(--text-light)', fontStyle: 'italic' }}>No active medications registered.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {level2Data?.medications?.map((m: any, i: number) => (
                      <div key={i} style={{ padding: '12px 16px', backgroundColor: 'var(--bg-color)', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong style={{ color: 'var(--text-primary)', fontSize: '15px' }}>{m.name}</strong>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
                            Dosage: <strong>{m.dosage}</strong> | Frequency: <strong>{m.frequency}</strong>
                          </div>
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>Started: {m.dateStarted}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 4: Clinical Reports & Uploaded Files */}
              <div className="glass-card" style={{ padding: '30px' }}>
                <h2 style={{ fontSize: '20px', marginBottom: '20px', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                  <FileText size={20} color="var(--primary-color)" />
                  <span>Laboratory & Clinical Reports</span>
                </h2>

                {level2Data?.documents && level2Data.documents.length === 0 ? (
                  <p style={{ fontSize: '14px', color: 'var(--text-light)', fontStyle: 'italic' }}>No report summaries or files attached.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {level2Data?.documents?.map((d: any) => (
                      <div key={d.id} style={{ display: 'flex', gap: '14px', padding: '16px', border: '1px solid var(--border-color)', borderRadius: '10px', backgroundColor: 'var(--card-solid)' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <FileText size={22} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <strong style={{ fontSize: '15px', color: 'var(--text-primary)', display: 'block' }}>{d.name}</strong>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>{d.contentSummary}</span>
                          
                          {d.fileName && (
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '8px' }}>
                              <span style={{ fontSize: '11px', background: 'var(--bg-color)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                                📎 {d.fileName} ({d.fileSize})
                              </span>
                              {d.fileData && (
                                <a 
                                  href={d.fileData} 
                                  download={d.fileName} 
                                  style={{ fontSize: '11.5px', color: 'var(--primary-color)', textDecoration: 'underline', fontWeight: 'bold' }}
                                >
                                  Download File
                                </a>
                              )}
                            </div>
                          )}
                          <span style={{ fontSize: '10px', color: 'var(--text-light)', display: 'block', marginTop: '6px' }}>Uploaded: {d.dateUploaded}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

        </div>

        {/* Right column: Emergency Contact list & HIPAA log tracker */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', position: 'sticky', top: '90px' }}>
          
          {/* Emergency ICE Contacts (Direct dial) */}
          <div className="glass-card" style={{ padding: '24px', border: '1.5px solid rgba(46, 204, 113, 0.2)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
              <Phone size={18} color="var(--accent-color)" />
              <span>Emergency ICE Contacts</span>
            </h3>

            {!unlocked ? (
              <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-light)' }}>
                <Lock size={20} style={{ marginBottom: '8px', color: 'var(--text-light)' }} />
                <p style={{ fontSize: '13px', margin: 0 }}>Contacts locked. Verify your credentials to unlock.</p>
              </div>
            ) : level2Data?.emergencyContacts && level2Data.emergencyContacts.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-light)', fontStyle: 'italic' }}>No contacts listed.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {level2Data?.emergencyContacts?.map((contact: any, index: number) => (
                  <div key={index} style={{ padding: '14px', border: `1.5px solid ${contact.isPrimary ? 'var(--accent-color)' : 'var(--border-color)'}`, borderRadius: '10px', backgroundColor: contact.isPrimary ? 'rgba(46, 204, 113, 0.04)' : 'white' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{contact.name}</strong>
                      {contact.isPrimary && (
                        <span style={{ fontSize: '8px', backgroundColor: 'var(--accent-color)', color: 'white', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                          Primary
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '12px', color: 'var(--text-light)', display: 'block', marginTop: '2px' }}>{contact.relationship}</span>
                    <a 
                      href={`tel:${contact.phone}`} 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        gap: '8px', 
                        fontSize: '13px', 
                        color: 'white', 
                        backgroundColor: 'var(--primary-color)',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        fontWeight: 'bold', 
                        marginTop: '10px',
                        textDecoration: 'none',
                        textAlign: 'center',
                        transition: 'background 0.2s'
                      }}
                    >
                      <Phone size={14} /> Call Contact ({contact.phone})
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* HIPAA & Security Audit Log Notice */}
          <div className="glass-card" style={{ padding: '24px', background: 'var(--primary-light)', border: '1px solid rgba(15, 76, 129, 0.15)' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--primary-color)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Lock size={16} />
              <span>Activity Access Log</span>
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--primary-color)', lineHeight: '1.4' }}>
              {unlocked ? (
                <>This profile has been accessed under <strong>Emergency direct-scan protocol</strong>.</>
              ) : (
                <>Access to detailed medical vault requires identity verification.</>
              )}
            </p>
            <div style={{ marginTop: '12px', padding: '10px', backgroundColor: 'var(--card-solid)', borderRadius: '6px', border: '1px solid rgba(15, 76, 129, 0.1)', fontSize: '11px', color: 'var(--text-secondary)' }}>
              🕒 Access Logged: <strong style={{ color: 'var(--text-primary)' }}>{new Date().toLocaleString()}</strong><br />
              📡 Action Type: <strong>{unlocked ? 'Direct QR Scan Access' : 'Identity Verification Pending'}</strong>
            </div>
          </div>

          {/* Quick Doctor Checklist / Clinical Guidelines */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>Clinical Guidelines</h3>
            <ul style={{ paddingLeft: '20px', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '10px', lineHeight: '1.4' }}>
              <li>Check public details first (like patient name and severe allergies) to assess immediate life-threatening risks.</li>
              <li>Unlock Level 2 access (blood group, organ donor status) and full medical history (medications, conditions, documents, address) only as needed for patient care.</li>
              <li>Remind the patient that every access, including emergency unlocks, is recorded in their vault's audit trail.</li>
              <li>Always remember to close the browser tab or window when you are finished to secure the patient's record.</li>
            </ul>
          </div>
          
        </div>

      </div>
    </div>
  );
}
