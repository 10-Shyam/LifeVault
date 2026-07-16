'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, User, Stethoscope, Lock, Mail, UserPlus, LogIn } from 'lucide-react';
import { Logo } from '@/components/Logo';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab') || 'login';

  const activeRole = searchParams.get('role') === 'doctor' ? 'doctor' : 'patient';
  const hideRoleParam = searchParams.get('hideRole') === 'true';

  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(tabParam === 'signup' ? 'signup' : 'login');
  const [role, setRole] = useState<'patient' | 'doctor'>(activeRole);

  // Sync state if query parameters change
  useEffect(() => {
    const r = searchParams.get('role');
    if (r === 'doctor') {
      setRole('doctor');
    } else if (r === 'patient') {
      setRole('patient');
    }
  }, [searchParams]);
  
  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [doctorLicense, setDoctorLicense] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [passwordType, setPasswordType] = useState('text');

  const handleSetRole = (newRole: 'patient' | 'doctor') => {
    setRole(newRole);
    setName('');
    setEmail('');
    setPassword('');
    setDoctorLicense('');
    setError(null);
    setPasswordType('text');
  };

  const handleSetTab = (newTab: 'login' | 'signup') => {
    setActiveTab(newTab);
    setName('');
    setEmail('');
    setPassword('');
    setDoctorLicense('');
    setError(null);
    setPasswordType('text');
    if (newTab === 'signup') {
      setRole('patient');
    }
  };

  useEffect(() => {
    handleSetTab(tabParam === 'signup' ? 'signup' : 'login');
  }, [tabParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload = {
        action: activeTab,
        email,
        password,
        role,
        name: activeTab === 'signup' ? name : undefined,
        doctorLicense: activeTab === 'signup' && role === 'doctor' ? doctorLicense : undefined
      };

      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Authentication failed. Please try again.');
        setLoading(false);
        return;
      }

      // Success
      router.refresh();
      const redirectPath = searchParams.get('redirect');
      if (redirectPath) {
        router.push(redirectPath);
      } else if (role === 'patient') {
        router.push('/dashboard');
      } else {
        router.push('/doctor');
      }
    } catch (err) {
      setError('A network error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '80vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      padding: '40px 20px',
      background: 'transparent'
    }}>
      <div 
        className="glass-card" 
        style={{ 
          width: '100%', 
          maxWidth: '440px', 
          padding: '36px 28px', 
          borderRadius: '6px', 
          background: '#ffffff'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <Logo size={28} showText={true} />
          <p style={{ fontSize: '11px', color: 'var(--text-light)', marginTop: '8px', marginBottom: '16px', letterSpacing: '0.8px', textTransform: 'uppercase', fontFamily: 'ui-monospace, monospace' }}>
            SECURE EMERGENCY ID SYSTEM
          </p>
          <h2 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
            {role === 'doctor' 
              ? (activeTab === 'login' ? 'Clinical Provider Login' : 'Provider Registration')
              : (activeTab === 'login' ? 'Patient Vault Login' : 'Create Patient Vault')
            }
          </h2>
        </div>



        <form key={role} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {error && (
            <div 
              style={{ 
                backgroundColor: 'var(--danger-light)', 
                color: 'var(--danger-color)', 
                padding: '10px 14px', 
                borderRadius: 'var(--radius-sm)', 
                fontSize: '13px',
                fontWeight: '500',
                borderLeft: '3px solid var(--danger-color)'
              }}
            >
              {error}
            </div>
          )}

          {/* Role selector */}
          {!hideRoleParam && (
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label">Account Type</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  type="button"
                  onClick={() => handleSetRole('patient')}
                  style={{ 
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '10px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${role === 'patient' ? 'var(--primary-color)' : 'var(--border-color)'}`,
                    background: role === 'patient' ? 'var(--primary-light)' : 'var(--card-solid)',
                    color: role === 'patient' ? 'var(--primary-color)' : 'var(--text-secondary)',
                    fontWeight: '500',
                    cursor: 'pointer',
                    fontSize: '13px',
                    transition: 'all var(--transition-fast)'
                  }}
                >
                  <User size={14} />
                  <span>Patient</span>
                </button>
                
                <button 
                  type="button"
                  onClick={() => handleSetRole('doctor')}
                  style={{ 
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '10px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${role === 'doctor' ? 'var(--secondary-color)' : 'var(--border-color)'}`,
                    background: role === 'doctor' ? 'var(--secondary-light)' : 'var(--card-solid)',
                    color: role === 'doctor' ? 'var(--secondary-color)' : 'var(--text-secondary)',
                    fontWeight: '500',
                    cursor: 'pointer',
                    fontSize: '13px',
                    transition: 'all var(--transition-fast)'
                  }}
                >
                  <Stethoscope size={14} />
                  <span>Clinical Provider</span>
                </button>
              </div>
            </div>
          )}

          {/* Register-only Name input */}
          {activeTab === 'signup' && (
            <div className="form-group">
              <label className="form-label" htmlFor="name">Full Name</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alexander Mercer"
                  className="form-input" 
                  required
                />
              </div>
            </div>
          )}

          {/* Email / Doctor ID input */}
          <div className="form-group">
            <label className="form-label" htmlFor={role === 'patient' ? 'patient-email' : 'doctor-id'}>
              {role === 'patient' ? 'Email Address' : 'Doctor ID'}
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                type={role === 'patient' ? 'email' : 'text'} 
                id={role === 'patient' ? 'patient-email' : 'doctor-id'}
                name={role === 'patient' ? 'patient-email' : 'doctor-id'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === 'patient' ? 'name@lifevault.com' : 'e.g. DOC-12345'}
                className="form-input" 
                autoComplete={activeTab === 'signup' ? 'new-email' : 'username'}
                required
              />
            </div>
          </div>

          {/* Password input */}
          <div className="form-group">
            <label className="form-label" htmlFor={role === 'patient' ? 'patient-password' : 'doctor-password'}>Password</label>
            <div style={{ position: 'relative' }}>
              <input 
                type={passwordType} 
                id={role === 'patient' ? 'patient-password' : 'doctor-password'}
                name={role === 'patient' ? 'patient-password' : 'doctor-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setPasswordType('password')}
                placeholder="••••••••"
                className="form-input" 
                autoComplete={activeTab === 'signup' ? 'new-password' : 'current-password'}
                required
              />
            </div>
          </div>

          {/* Doctor register-only License input */}
          {activeTab === 'signup' && role === 'doctor' && (
            <div className="form-group">
              <label className="form-label" htmlFor="doctorLicense">Doctor ID</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  id="doctorLicense"
                  value={doctorLicense}
                  onChange={(e) => setDoctorLicense(e.target.value)}
                  placeholder="e.g. DOC-12345"
                  className="form-input" 
                  required
                />
              </div>
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ 
              marginTop: '10px', 
              padding: '14px', 
              fontSize: '15px', 
              background: role === 'doctor' ? 'var(--secondary-color)' : 'var(--primary-color)' 
            }}
            disabled={loading}
          >
            {loading ? 'Please wait...' : activeTab === 'login' ? 'Login Securely' : 'Create Secure Vault'}
          </button>

          {/* Bottom switch link */}
          <div style={{ textAlign: 'center', marginTop: '4px' }}>
            {activeTab === 'login' ? (
              <button
                type="button"
                onClick={() => handleSetTab('signup')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-light)',
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0'
                }}
              >
                <UserPlus size={13} />
                Don&apos;t have an account? <strong style={{ color: 'var(--primary-color)', marginLeft: '3px' }}>Create Account</strong>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSetTab('login')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-light)',
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0'
                }}
              >
                <LogIn size={13} />
                Already have an account? <strong style={{ color: 'var(--primary-color)', marginLeft: '3px' }}>Sign In</strong>
              </button>
            )}
          </div>
        </form>      </div>
    </div>
  );
}
