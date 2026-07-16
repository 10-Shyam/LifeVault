'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { 
  ShieldAlert, 
  Plus, 
  Trash2, 
  User, 
  Heart, 
  HeartPulse,
  Activity, 
  FileText,
  Save,
  CheckCircle,
  AlertTriangle,
  Lock,
  Unlock,
  QrCode as QrCodeIcon,
  Phone,
  History
} from 'lucide-react';

import QRCode from 'qrcode';

export default function PatientDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [vault, setVault] = useState<any>({
    bloodType: 'Unknown',
    height: '—',
    weight: '—',
    organDonor: false,
    allergies: [],
    conditions: [],
    medications: [],
    emergencyContacts: [],
    documents: [],
    emergencyModeActive: true
  });
  const [audits, setAudits] = useState<any[]>([]);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [tunnelUrl, setTunnelUrl] = useState<string>('');
  
  // QR generation simulator states
  const [isCardGenerated, setIsCardGenerated] = useState<boolean>(false);
  const [generationStep, setGenerationStep] = useState<'idle' | 'encrypting' | 'registering' | 'signing' | 'done'>('idle');
  const [generationProgress, setGenerationProgress] = useState(0);
  
  // Height/Weight/Address UI state split
  const [heightVal, setHeightVal] = useState('');
  const [heightUnit, setHeightUnit] = useState('cm');
  const [weightVal, setWeightVal] = useState('');
  const [weightUnit, setWeightUnit] = useState('kg');
  const [addressVal, setAddressVal] = useState('');
  const hasLoadedRef = useRef(false);
  
  // Dashboard navigation tabs
  const [activeTab, setActiveTab] = useState<'vitals' | 'allergies' | 'meds' | 'contacts' | 'audits'>('vitals');
  
  // UI indicators
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form Temp States for adding new list items
  const [newAllergy, setNewAllergy] = useState({ name: '', severity: 'Mild' as 'Mild' | 'Moderate' | 'Severe', notes: '' });
  const [newCondition, setNewCondition] = useState({ name: '', dateDiagnosed: '', status: 'Active' as 'Active' | 'Resolved' });
  const [newMed, setNewMed] = useState({ name: '', dosage: '', frequency: '', dateStarted: '' });
  const [newContact, setNewContact] = useState({ name: '', relationship: '', phone: '', isPrimary: false });
  // File upload state — supports multiple files
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // References (print removed)

  // 1. Fetch Session and Patient Data
  const fetchData = async () => {
    try {
      setLoading(true);
      const authRes = await fetch('/api/auth');
      if (!authRes.ok) {
        router.push('/login');
        return;
      }
      const authData = await authRes.json();
      setUser(authData.user);

      // Fetch Patient Vault
      const vaultRes = await fetch('/api/patient', { cache: 'no-store' });
      if (vaultRes.ok) {
        const vaultData = await vaultRes.json();
        if (vaultData.vault) {
          setVault(vaultData.vault);
        }
      }

      // Fetch Audit Logs
      const auditRes = await fetch('/api/patient/audit', { cache: 'no-store' });
      if (auditRes.ok) {
        const auditData = await auditRes.json();
        setAudits(auditData.audits || []);
      }

    } catch (e) {
      console.error('Failed to load dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Fetch tunnel URL
  useEffect(() => {
    fetch('/api/tunnel-url?t=' + Date.now(), { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (data.url) {
          setTunnelUrl(data.url);
        }
      })
      .catch(err => console.error('Failed to fetch tunnel URL:', err));
  }, []);

  // 2. Generate QR Code
  useEffect(() => {
    if (user?.id) {
      const origin = tunnelUrl || window.location.origin;
      const emergencyUrl = `${origin}/emergency/${user.id}`;
      QRCode.toDataURL(emergencyUrl, { margin: 1.5, width: 250 })
      .then(url => setQrCodeUrl(url))
      .catch(err => console.error('Failed to generate QR:', err));
    }
  }, [user, tunnelUrl]);

  const handleDownloadCard = () => {
    if (!user || !vault || !qrCodeUrl) return;

    const canvas = document.createElement('canvas');
    const scale = 3; // High-DPI Scale
    const cardW = 324 * scale; // 3.375in * 96 * 3 = 972px
    const cardH = 204 * scale; // 2.125in * 96 * 3 = 612px
    const spacer = 12 * scale; // Gap between cards

    canvas.width = cardW * 2 + spacer;
    canvas.height = cardH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Helper: Draw Pulse line on Back Side
    const drawPulseLine = (offsetX: number) => {
      ctx.save();
      ctx.translate(offsetX, 0);
      ctx.beginPath();
      const waveY = cardH - 50 * scale;
      ctx.moveTo(0, waveY);
      ctx.lineTo(25 * scale, waveY);
      ctx.lineTo(35 * scale, waveY - 30 * scale);
      ctx.lineTo(45 * scale, waveY + 50 * scale);
      ctx.lineTo(55 * scale, waveY - 70 * scale);
      ctx.lineTo(65 * scale, waveY + 20 * scale);
      ctx.lineTo(75 * scale, waveY - 15 * scale);
      ctx.lineTo(85 * scale, waveY);
      ctx.lineTo(cardW, waveY);
      ctx.strokeStyle = '#139499'; // Clinical Teal
      ctx.lineWidth = 3 * scale;
      ctx.stroke();
      ctx.restore();
    };

    // Helper: Draw Medical Cross Outlines
    const drawMedicalCross = (cx: number, cy: number, pW: number, pH: number, r: number) => {
      ctx.save();
      ctx.strokeStyle = '#139499';
      ctx.lineWidth = 2 * scale;

      // Draw vertical pill shape
      ctx.beginPath();
      ctx.roundRect(cx - pW / 2, cy - pH / 2, pW, pH, r);
      ctx.stroke();

      // Draw horizontal pill shape
      ctx.beginPath();
      ctx.roundRect(cx - pH / 2, cy - pW / 2, pH, pW, r);
      ctx.stroke();

      ctx.restore();
    };

    // Helper: Draw Card rounded boundaries
    const drawCardBackground = (offsetX: number, isDark: boolean) => {
      ctx.save();
      ctx.fillStyle = isDark ? '#1b294a' : '#ffffff'; // Dark navy or White
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1 * scale;
      const r = 12 * scale;

      ctx.beginPath();
      ctx.moveTo(offsetX + r, 0);
      ctx.lineTo(offsetX + cardW - r, 0);
      ctx.quadraticCurveTo(offsetX + cardW, 0, offsetX + cardW, r);
      ctx.lineTo(offsetX + cardW, cardH - r);
      ctx.quadraticCurveTo(offsetX + cardW, cardH, offsetX + cardW - r, cardH);
      ctx.lineTo(offsetX + r, cardH);
      ctx.quadraticCurveTo(offsetX, cardH, offsetX, cardH - r);
      ctx.lineTo(offsetX, r);
      ctx.quadraticCurveTo(offsetX, 0, offsetX + r, 0);
      ctx.closePath();
      ctx.fill();
      if (!isDark) ctx.stroke();
      ctx.restore();
    };

    // 1. Draw SIDE 2: FRONT SIDE (Left side)
    drawCardBackground(0, false);

    // Front: Right side rounded teal tab accent
    ctx.fillStyle = '#139499';
    ctx.beginPath();
    ctx.moveTo(cardW, 35 * scale);
    ctx.bezierCurveTo(cardW - 8 * scale, 40 * scale, cardW - 8 * scale, 75 * scale, cardW, 80 * scale);
    ctx.closePath();
    ctx.fill();

    // Front: Bottom strips (Teal & Navy)
    // Left strip: Teal
    ctx.fillStyle = '#139499';
    ctx.beginPath();
    ctx.moveTo(0, cardH - 26 * scale);
    ctx.lineTo(155 * scale, cardH - 26 * scale);
    ctx.lineTo(147 * scale, cardH);
    ctx.lineTo(0, cardH);
    ctx.closePath();
    ctx.fill();

    // Right strip: Navy
    ctx.fillStyle = '#1b294a';
    ctx.beginPath();
    ctx.moveTo(155 * scale, cardH - 26 * scale);
    ctx.lineTo(cardW, cardH - 26 * scale);
    ctx.lineTo(cardW, cardH);
    ctx.lineTo(147 * scale, cardH);
    ctx.closePath();
    ctx.fill();

    // Left strip text (lifevault.com)
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${7 * scale}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('lifevault.com', 73 * scale, cardH - 13 * scale);

    // Front Content Layer
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    // Left Column Divider Dotted Line
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1 * scale;
    ctx.setLineDash([2 * scale, 3 * scale]);
    ctx.beginPath();
    ctx.moveTo(145 * scale, 20 * scale);
    ctx.lineTo(145 * scale, cardH - 40 * scale);
    ctx.stroke();
    ctx.setLineDash([]); // clear dash

    // Left Column Logo & cross
    drawMedicalCross(35 * scale, 32 * scale, 7 * scale, 22 * scale, 3.5 * scale);
    ctx.font = `bold ${13 * scale}px sans-serif`;
    ctx.fillStyle = '#1b294a';
    ctx.fillText('LifeVault', 52 * scale, 22 * scale);
    ctx.font = `bold ${5.5 * scale}px sans-serif`;
    ctx.fillStyle = '#139499';
    ctx.fillText('SECURE ID', 52 * scale, 37 * scale);

    // Right Column: Patient Name
    ctx.font = `bold ${16 * scale}px sans-serif`;
    ctx.fillStyle = '#1b294a';
    ctx.fillText(user.name.toUpperCase(), 160 * scale, 22 * scale);

    // Patient ID Subtitle
    ctx.font = `bold ${7 * scale}px sans-serif`;
    ctx.fillStyle = '#139499';
    ctx.fillText(`EMERGENCY ID: ${user.id.substring(4, 12).toUpperCase()}`, 160 * scale, 41 * scale);

    // Draw Contact Details List (vertical stacking)
    const drawFrontItem = (yVal: number, line1: string, line2: string, icon: string) => {
      // Teal badge circle
      ctx.fillStyle = '#139499';
      ctx.beginPath();
      const circleX = 170 * scale;
      const circleY = yVal + 7 * scale;
      ctx.arc(circleX, circleY, 6.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Icon text
      ctx.font = `${6 * scale}px sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, circleX, circleY);

      // Value lines
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#1b294a';
      ctx.font = `bold ${7 * scale}px sans-serif`;
      ctx.fillText(line1, 182 * scale, yVal);

      ctx.fillStyle = '#64748b';
      ctx.font = `${6.5 * scale}px sans-serif`;
      ctx.fillText(line2, 182 * scale, yVal + 7.5 * scale);
    };

    // Phone (ICE Contacts)
    const primaryPhone = vault.emergencyContacts.length > 0 
      ? `${vault.emergencyContacts[0].name}: ${vault.emergencyContacts[0].phone}`
      : 'No primary contact';
    const secondaryPhone = vault.emergencyContacts.length > 1 
      ? `${vault.emergencyContacts[1].name}: ${vault.emergencyContacts[1].phone}`
      : 'No secondary contact';
    drawFrontItem(58 * scale, primaryPhone, secondaryPhone, '📞');

    // Home Address
    const addressVal = vault.address || 'No home address listed';
    let addrLine1 = addressVal;
    let addrLine2 = '';
    if (addressVal !== 'No home address listed' && addressVal.includes(',')) {
      const idx = addressVal.indexOf(',');
      addrLine1 = addressVal.substring(0, idx).trim();
      addrLine2 = addressVal.substring(idx + 1).trim();
    }
    drawFrontItem(83 * scale, addrLine1, addrLine2, '📍');

    // Medical ID
    drawFrontItem(108 * scale, `Patient ID: ${user.id.substring(4, 12).toUpperCase()}`, '', '🔒');

    // QR Code Frame placeholder (on left column)
    const qrSize = 60 * scale;
    const qrX = 72.5 * scale - qrSize / 2;
    const qrY = 62 * scale;

    ctx.restore();

    // 2. Draw SIDE 1: BACK SIDE (Right side)
    const backOffsetX = cardW + spacer;
    drawCardBackground(backOffsetX, true);
    drawPulseLine(backOffsetX);

    // Back Content: centered Company Name & Logo
    ctx.save();
    ctx.translate(backOffsetX, 0);

    const backCX = cardW / 2;
    const backCY = cardH / 2 - 25 * scale;

    // Draw Cross outlines
    drawMedicalCross(backCX, backCY, 10 * scale, 30 * scale, 5 * scale);

    // LifeVault brand name
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${24 * scale}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LifeVault', backCX, backCY + 36 * scale);

    // Tagline
    ctx.fillStyle = '#8ba3a3';
    ctx.font = `bold ${8 * scale}px sans-serif`;
    ctx.fillText('SECURE EMERGENCY ID', backCX, backCY + 52 * scale);

    ctx.restore();

    // 3. Load QR Image and draw it on the Front card (Left side) asynchronously
    const img = new Image();
    img.onload = () => {
      // Draw QR container light gray background
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(qrX - 4 * scale, qrY - 4 * scale, qrSize + 8 * scale, qrSize + 8 * scale, 5 * scale);
      ctx.fill();

      // Draw QR Code
      ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
      
      // Draw scan caption below QR code
      ctx.fillStyle = '#64748b';
      ctx.font = `bold ${5.5 * scale}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('SCAN IN EMERGENCY', qrX + qrSize / 2, qrY + qrSize + 8 * scale);

      // Trigger download
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (!blob) {
            triggerDataUrlDownload();
            return;
          }
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.download = 'LifeVault_Emergency_Card.png';
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 100);
        }, 'image/png');
      } else {
        triggerDataUrlDownload();
      }

      function triggerDataUrlDownload() {
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = 'LifeVault_Emergency_Card.png';
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    };
    img.src = qrCodeUrl;
  };

  // Load and parse initial vault values on data fetch
  useEffect(() => {
    if (vault && !hasLoadedRef.current && vault.bloodType !== undefined) {
      const h = vault.height || '';
      if (h.includes('cm')) {
        setHeightVal(h.replace('cm', '').trim());
        setHeightUnit('cm');
      } else if (h.includes('ft') || h.includes('in') || h.includes("'") || h.includes('"')) {
        setHeightVal(h.replace('ft/in', '').replace('ft', '').trim());
        setHeightUnit('ft/in');
      } else if (h !== '—') {
        setHeightVal(h);
      }

      const w = vault.weight || '';
      if (w.includes('kg')) {
        setWeightVal(w.replace('kg', '').trim());
        setWeightUnit('kg');
      } else if (w.includes('lbs')) {
        setWeightVal(w.replace('lbs', '').trim());
        setWeightUnit('lbs');
      } else if (w !== '—') {
        setWeightVal(w);
      }

      setAddressVal(vault.address || '');
      
      if (vault.patientId) {
        hasLoadedRef.current = true;
      }
    }
  }, [vault]);

  // Calculate profile completeness score based on specific checks
  const profileChecks = [
    { id: 'blood', label: 'Select Blood Type', done: vault.bloodType && vault.bloodType !== 'Unknown' && vault.bloodType !== '—' },
    { id: 'gender', label: 'Select Gender', done: vault.gender && vault.gender !== 'Unknown' && vault.gender !== '—' },
    { id: 'height', label: 'Specify Height', done: !!heightVal && heightVal !== '—' },
    { id: 'weight', label: 'Specify Weight', done: !!weightVal && weightVal !== '—' },
    { id: 'allergies', label: 'Allergies Profile', done: vault.allergies.length > 0 || vault.noKnownAllergies },
    { id: 'conditions', label: 'Chronic Conditions', done: vault.conditions.length > 0 || vault.noKnownConditions },
    { id: 'meds', label: 'Medications Profile', done: vault.medications.length > 0 || vault.noKnownMedications },
    { id: 'contacts', label: 'Emergency Contacts', done: vault.emergencyContacts.length > 0 }
  ];

  const completenessPercentage = Math.round(
    (profileChecks.filter(c => c.done).length / profileChecks.length) * 100
  );

  // Auto-reset card generation if profile becomes incomplete
  useEffect(() => {
    if (completenessPercentage < 100 && (isCardGenerated || generationStep !== 'idle')) {
      setIsCardGenerated(false);
      setGenerationStep('idle');
      setGenerationProgress(0);
    }
  }, [completenessPercentage]);

  // 3. Save Vault changes
  const saveVault = async (updatedVault: any) => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch('/api/patient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedVault)
      });
      if (res.ok) {
        const data = await res.json();
        setVault(data.vault);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
        
        // Refresh audits since self-service action logs an audit
        const auditRes = await fetch('/api/patient/audit', { cache: 'no-store' });
        if (auditRes.ok) {
          const auditData = await auditRes.json();
          setAudits(auditData.audits || []);
        }
      }
    } catch (e) {
      console.error('Failed to save vault:', e);
    } finally {
      setSaving(false);
    }
  };

  // Export Audits to CSV
  const handleExportCSV = () => {
    if (audits.length === 0) return;
    const headers = ['Date & Time', 'Action', 'Doctor / Responder Name', 'License / ID', 'Details'];
    const rows = audits.map(audit => [
      `"${new Date(audit.timestamp).toLocaleString()}"`,
      `"${audit.action.replace(/"/g, '""')}"`,
      `"${audit.doctorName.replace(/"/g, '""')}"`,
      `"${audit.doctorLicense.replace(/"/g, '""')}"`,
      `"${audit.details.replace(/"/g, '""')}"`
    ]);
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `lifevault_access_history_${user?.id || 'export'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // List Modification Handlers
  const handleAddAllergy = () => {
    if (!newAllergy.name) return;
    const list = [...vault.allergies, newAllergy];
    saveVault({ ...vault, allergies: list });
    setNewAllergy({ name: '', severity: 'Mild', notes: '' });
  };

  const handleRemoveAllergy = (index: number) => {
    const list = vault.allergies.filter((_: any, i: number) => i !== index);
    saveVault({ ...vault, allergies: list });
  };

  const handleAddCondition = () => {
    if (!newCondition.name) return;
    const list = [...vault.conditions, { ...newCondition, dateDiagnosed: newCondition.dateDiagnosed || new Date().toISOString().split('T')[0] }];
    saveVault({ ...vault, conditions: list });
    setNewCondition({ name: '', dateDiagnosed: '', status: 'Active' });
  };

  const handleRemoveCondition = (index: number) => {
    const list = vault.conditions.filter((_: any, i: number) => i !== index);
    saveVault({ ...vault, conditions: list });
  };

  const handleAddMedication = () => {
    if (!newMed.name) return;
    const list = [...vault.medications, { ...newMed, dateStarted: newMed.dateStarted || new Date().toISOString().split('T')[0] }];
    saveVault({ ...vault, medications: list });
    setNewMed({ name: '', dosage: '', frequency: '', dateStarted: '' });
  };

  const handleRemoveMedication = (index: number) => {
    const list = vault.medications.filter((_: any, i: number) => i !== index);
    saveVault({ ...vault, medications: list });
  };

  const handleAddContact = () => {
    if (!newContact.name || !newContact.phone) return;
    let list = [...vault.emergencyContacts];
    if (newContact.isPrimary) {
      // Uncheck other primary contacts
      list = list.map(c => ({ ...c, isPrimary: false }));
    }
    list.push(newContact);
    saveVault({ ...vault, emergencyContacts: list });
    setNewContact({ name: '', relationship: '', phone: '', isPrimary: false });
  };

  const handleRemoveContact = (index: number) => {
    const list = vault.emergencyContacts.filter((_: any, i: number) => i !== index);
    saveVault({ ...vault, emergencyContacts: list });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const incoming = Array.from(files);
      setSelectedFiles(prev => {
        // Deduplicate by name
        const existing = new Set(prev.map(f => f.name));
        return [...prev, ...incoming.filter(f => !existing.has(f.name))];
      });
      // Reset input so same file can be re-selected if removed
      e.target.value = '';
    }
  };

  const handleAddDocument = () => {
    if (selectedFiles.length === 0) return;

    const readAndAdd = (files: File[], accumulated: any[]) => {
      if (files.length === 0) {
        // All files read — animate progress then save
        setUploadProgress(0);
        let progress = 0;
        const interval = setInterval(() => {
          progress += 20;
          setUploadProgress(progress);
          if (progress >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              saveVault({ ...vault, documents: [...vault.documents, ...accumulated] });
              setSelectedFiles([]);
              setUploadProgress(null);
            }, 300);
          }
        }, 80);
        return;
      }
      const [file, ...rest] = files;
      const reader = new FileReader();
      reader.onload = () => {
        const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
        accumulated.push({
          id: 'doc_' + Math.random().toString(36).substring(2, 9),
          name: nameWithoutExt,
          dateUploaded: new Date().toISOString().split('T')[0],
          contentSummary: `Uploaded file: ${file.name}`,
          fileName: file.name,
          fileSize: `${(file.size / 1024).toFixed(1)} KB`,
          fileType: file.type || 'Unknown',
          fileData: reader.result as string
        });
        readAndAdd(rest, accumulated);
      };
      reader.readAsDataURL(file);
    };

    readAndAdd([...selectedFiles], []);
  };

  const handleRemoveDocument = (id: string) => {
    const list = vault.documents.filter((d: any) => d.id !== id);
    saveVault({ ...vault, documents: list });
  };

  const handleGenerateCard = () => {
    if (completenessPercentage < 100) return;
    
    setGenerationStep('encrypting');
    setGenerationProgress(15);
    
    setTimeout(() => {
      setGenerationStep('registering');
      setGenerationProgress(50);
      
      setTimeout(() => {
        setGenerationStep('signing');
        setGenerationProgress(85);
        
        setTimeout(() => {
          setGenerationStep('done');
          setGenerationProgress(100);
          setIsCardGenerated(true);
        }, 800);
      }, 800);
    }, 800);
  };



  if (loading) {
    return (
      <div style={{ height: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
        <div style={{ width: '48px', height: '48px', border: '4px solid var(--border-color)', borderTopColor: 'var(--primary-color)', borderRadius: '50%', animation: 'dash 1.5s linear infinite' }} />
        <p style={{ color: 'var(--text-light)', fontSize: '15px' }}>Retrieving your secure LifeVault...</p>
      </div>
    );
  }



  return (
    <div className="container" style={{ padding: '40px 24px', maxWidth: '1100px' }}>
      


      {/* Screen layout */}
      <div className="dashboard-grid">
        
        {/* Left Side: Medical Editor and Navigation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Dashboard Header Banner */}
          <div 
            className="glass-card" 
            style={{ 
              padding: '30px', 
              background: 'linear-gradient(135deg, var(--primary-light) 0%, rgba(255,255,255,0.9) 100%)',
              borderLeft: '5px solid var(--primary-color)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px', position: 'relative' }}>
              <div>
                <h1 style={{ fontSize: '28px', color: 'var(--primary-color)' }}>Welcome to your LifeVault</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginTop: '4px' }}>
                  Manage your health records, toggle response permissions, and inspect doctor check logs.
                </p>
              </div>

              {/* Save State Indicator - Layout Stable to prevent page blinking */}
              <div style={{ minWidth: '120px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', fontSize: '14px', alignSelf: 'center' }}>
                {saving && (
                  <span style={{ color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '12px', height: '12px', border: '2px solid var(--border-color)', borderTopColor: 'var(--primary-color)', borderRadius: '50%', animation: 'dash 1s linear infinite' }} />
                    Saving...
                  </span>
                )}
                {saveSuccess && (
                  <span style={{ color: 'var(--accent-color)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle size={16} /> Saved!
                  </span>
                )}
              </div>
            </div>
            
            {/* Completion Progress Bar */}
            <div style={{ marginTop: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                <span>LifeVault Profile Strength</span>
                <span>{completenessPercentage}%</span>
              </div>
              <div style={{ width: '100%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${completenessPercentage}%`, height: '100%', backgroundColor: completenessPercentage === 100 ? 'var(--accent-color)' : 'var(--secondary-color)', borderRadius: '4px', transition: 'width 0.4s ease' }} />
              </div>
            </div>
          </div>

          {/* Tab Selection Row */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', gap: '10px', overflowX: 'auto' }}>
            <button 
              onClick={() => setActiveTab('vitals')}
              style={{ padding: '12px 18px', border: 'none', background: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'vitals' ? 'var(--primary-color)' : 'var(--text-light)', borderBottom: activeTab === 'vitals' ? '3px solid var(--primary-color)' : '3px solid transparent', fontSize: '14px', whiteSpace: 'nowrap' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><User size={16} /> Vitals & General</div>
            </button>
            <button 
              onClick={() => setActiveTab('allergies')}
              style={{ padding: '12px 18px', border: 'none', background: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'allergies' ? 'var(--primary-color)' : 'var(--text-light)', borderBottom: activeTab === 'allergies' ? '3px solid var(--primary-color)' : '3px solid transparent', fontSize: '14px', whiteSpace: 'nowrap' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldAlert size={16} /> 
                Allergies & Conditions
                {((vault.allergies.length > 0 || vault.noKnownAllergies) && (vault.conditions.length > 0 || vault.noKnownConditions)) ? ' ✅' : ''}
              </div>
            </button>
            <button 
              onClick={() => setActiveTab('meds')}
              style={{ padding: '12px 18px', border: 'none', background: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'meds' ? 'var(--primary-color)' : 'var(--text-light)', borderBottom: activeTab === 'meds' ? '3px solid var(--primary-color)' : '3px solid transparent', fontSize: '14px', whiteSpace: 'nowrap' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HeartPulse size={16} /> 
                Meds & Docs
                {(vault.medications.length > 0 || vault.noKnownMedications) ? ' ✅' : ''}
              </div>
            </button>
            <button 
              onClick={() => setActiveTab('contacts')}
              style={{ padding: '12px 18px', border: 'none', background: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'contacts' ? 'var(--primary-color)' : 'var(--text-light)', borderBottom: activeTab === 'contacts' ? '3px solid var(--primary-color)' : '3px solid transparent', fontSize: '14px', whiteSpace: 'nowrap' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Activity size={16} /> ICE Contacts</div>
            </button>
            <button 
              onClick={() => setActiveTab('audits')}
              style={{ padding: '12px 18px', border: 'none', background: 'none', cursor: 'pointer', fontWeight: '600', color: activeTab === 'audits' ? 'var(--primary-color)' : 'var(--text-light)', borderBottom: activeTab === 'audits' ? '3px solid var(--primary-color)' : '3px solid transparent', fontSize: '14px', whiteSpace: 'nowrap' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><History size={16} /> Audit Trails ({audits.length})</div>
            </button>
          </div>

          {/* Active Tab Panel Body */}
          <div className="glass-card" style={{ padding: '30px' }}>
            
            {/* TAB 1: Vitals */}
            {activeTab === 'vitals' && (
              <div>
                <h3 style={{ fontSize: '18px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Patient Vitals Profile</h3>
                <div className="vitals-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="bloodType">Blood Type</label>
                    <select 
                      id="bloodType"
                      value={vault.bloodType} 
                      onChange={(e) => {
                        const updated = { ...vault, bloodType: e.target.value };
                        setVault(updated);
                        saveVault(updated);
                      }}
                      className="form-select"
                    >
                      <option value="Unknown">Select Blood Type</option>
                      <option value="A-Positive">A+</option>
                      <option value="A-Negative">A-</option>
                      <option value="B-Positive">B+</option>
                      <option value="B-Negative">B-</option>
                      <option value="AB-Positive">AB+</option>
                      <option value="AB-Negative">AB-</option>
                      <option value="O-Positive">O+</option>
                      <option value="O-Negative">O-</option>
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label" htmlFor="gender">Gender</label>
                    <select 
                      id="gender"
                      value={vault.gender || 'Unknown'} 
                      onChange={(e) => {
                        const updated = { ...vault, gender: e.target.value };
                        setVault(updated);
                        saveVault(updated);
                      }}
                      className="form-select"
                      disabled={saving}
                    >
                      <option value="Unknown">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', height: '100%', paddingLeft: '10px' }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', marginTop: '24px' }}>
                      <input 
                        type="checkbox" 
                        checked={vault.organDonor} 
                        onChange={(e) => {
                          const updated = { ...vault, organDonor: e.target.checked };
                          setVault(updated);
                          saveVault(updated);
                        }}
                        style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                      />
                      <strong style={{ fontSize: '15px' }}>Organ Donor Status (Active)</strong>
                    </label>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="height">Height</label>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <input 
                        type="text" 
                        id="height"
                        value={heightVal}
                        onChange={(e) => {
                          setHeightVal(e.target.value);
                          const h = e.target.value ? `${e.target.value} ${heightUnit}` : '—';
                          setVault({ ...vault, height: h });
                        }}
                        onBlur={(e) => {
                          const h = e.target.value ? `${e.target.value} ${heightUnit}` : '—';
                          saveVault({ ...vault, height: h });
                        }}
                        placeholder={heightUnit === 'cm' ? 'e.g. 180' : "e.g. 5'11"}
                        className="form-input"
                        style={{ flex: 1 }}
                      />
                      <select 
                        value={heightUnit} 
                        onChange={(e) => {
                          const unit = e.target.value;
                          setHeightUnit(unit);
                          // Only update local state — no API call to prevent blink
                          const h = heightVal ? `${heightVal} ${unit}` : '—';
                          setVault({ ...vault, height: h });
                        }}
                        className="form-select"
                        style={{ width: '110px', flexShrink: 0 }}
                      >
                        <option value="cm">cm</option>
                        <option value="ft/in">feet</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="weight">Weight</label>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <input 
                        type="text" 
                        id="weight"
                        value={weightVal}
                        onChange={(e) => {
                          setWeightVal(e.target.value);
                          const w = e.target.value ? `${e.target.value} ${weightUnit}` : '—';
                          setVault({ ...vault, weight: w });
                        }}
                        onBlur={(e) => {
                          const w = e.target.value ? `${e.target.value} ${weightUnit}` : '—';
                          saveVault({ ...vault, weight: w });
                        }}
                        placeholder={weightUnit === 'kg' ? 'e.g. 75' : 'e.g. 165'}
                        className="form-input"
                        style={{ flex: 1 }}
                      />
                      <select 
                        value={weightUnit} 
                        onChange={(e) => {
                          const unit = e.target.value;
                          setWeightUnit(unit);
                          // Only update local state — no API call to prevent blink
                          const w = weightVal ? `${weightVal} ${unit}` : '—';
                          setVault({ ...vault, weight: w });
                        }}
                        className="form-select"
                        style={{ width: '110px', flexShrink: 0 }}
                      >
                        <option value="kg">kg</option>
                        <option value="lbs">lbs</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Allergies & Conditions */}
            {activeTab === 'allergies' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>

                {/* Allergies Section */}
                <div className="glass-card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Allergies</h3>
                    <span style={{ fontSize: '12px', color: 'var(--text-light)', fontStyle: 'italic' }}>Severe reactions appear first on emergency card</span>
                  </div>

                  {/* No Known Allergies toggle card */}
                  <div
                    onClick={() => {
                      if (saving) return;
                      const nextVal = !vault.noKnownAllergies;
                      const updated = { ...vault, noKnownAllergies: nextVal, allergies: nextVal ? [] : vault.allergies };
                      setVault(updated);
                      saveVault(updated);
                    }}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '14px', 
                      cursor: saving ? 'default' : 'pointer', 
                      padding: '16px 20px', 
                      backgroundColor: vault.noKnownAllergies ? 'rgba(46, 204, 113, 0.08)' : 'var(--bg-color)', 
                      borderRadius: '12px', 
                      border: `2.5px solid ${vault.noKnownAllergies ? 'var(--accent-color)' : 'var(--border-color)'}`, 
                      marginBottom: '16px', 
                      transition: 'all 0.2s ease',
                      userSelect: 'none',
                      pointerEvents: saving ? 'none' : 'auto',
                      opacity: saving ? 0.6 : 1
                    }}
                  >
                    <div style={{ 
                      width: '22px', 
                      height: '22px', 
                      borderRadius: '50%', 
                      border: `2px solid ${vault.noKnownAllergies ? 'var(--accent-color)' : 'var(--text-light)'}`, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      backgroundColor: vault.noKnownAllergies ? 'var(--accent-color)' : 'transparent',
                      color: 'white',
                      transition: 'all 0.2s ease',
                      flexShrink: 0
                    }}>
                      {vault.noKnownAllergies && <CheckCircle size={14} color="white" />}
                    </div>
                    <div>
                      <strong style={{ fontSize: '15px', color: vault.noKnownAllergies ? 'var(--accent-color)' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        No Known Allergies (NKA) {vault.noKnownAllergies && '✅'}
                      </strong>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Check this if the patient has no known drug, food, or environmental allergies
                      </p>
                    </div>
                  </div>

                  {/* Allergy list or empty state */}
                  {!vault.noKnownAllergies && (
                    <>
                      {vault.allergies.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '24px', backgroundColor: 'var(--bg-color)', borderRadius: '8px', marginBottom: '16px', border: '1.5px dashed var(--border-color)' }}>
                          <ShieldAlert size={28} color="var(--warning-color)" style={{ margin: '0 auto 8px auto' }} />
                          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '600' }}>No allergies added yet</p>
                          <p style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '4px' }}>Add known reactions below, or check "No Known Allergies" above</p>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                          {vault.allergies
                            .slice()
                            .sort((a: any, b: any) => ['Severe','Moderate','Mild'].indexOf(a.severity) - ['Severe','Moderate','Mild'].indexOf(b.severity))
                            .map((allergy: any, index: number) => (
                            <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: allergy.severity === 'Severe' ? 'var(--danger-light)' : 'var(--bg-color)', borderRadius: '8px', borderLeft: `3px solid ${allergy.severity === 'Severe' ? 'var(--danger-color)' : allergy.severity === 'Moderate' ? 'var(--warning-color)' : 'var(--border-color)'}` }}>
                              <div>
                                <strong>{allergy.name}</strong>
                                {allergy.notes && <span style={{ color: 'var(--text-light)', fontSize: '13px', marginLeft: '10px' }}>— {allergy.notes}</span>}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span className={`badge badge-${allergy.severity.toLowerCase()}`}>{allergy.severity}</span>
                                <button onClick={() => handleRemoveAllergy(index)} style={{ border: 'none', background: 'none', color: 'var(--danger-color)', cursor: 'pointer' }}><Trash2 size={16} /></button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add allergy form */}
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                        <p style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '14px' }}>Add an Allergy</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', alignItems: 'end' }}>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Allergen (What causes reaction?)</label>
                            <input type="text" placeholder="e.g. Penicillin, Peanuts, Latex" value={newAllergy.name} onChange={(e) => setNewAllergy({ ...newAllergy, name: e.target.value })} className="form-input" />
                          </div>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Severity (How bad is it?)</label>
                            <select value={newAllergy.severity} onChange={(e) => setNewAllergy({ ...newAllergy, severity: e.target.value as any })} className="form-select">
                              <option value="Mild">Mild (e.g. slight itch)</option>
                              <option value="Moderate">Moderate (e.g. hives)</option>
                              <option value="Severe">Severe (e.g. breathing difficulty)</option>
                            </select>
                          </div>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Reaction Details (Optional)</label>
                            <input type="text" placeholder="e.g. skin rash, swelling, anaphylaxis" value={newAllergy.notes} onChange={(e) => setNewAllergy({ ...newAllergy, notes: e.target.value })} className="form-input" />
                          </div>
                          <button 
                            onClick={handleAddAllergy} 
                            className="btn btn-primary" 
                            style={{ height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '0 16px' }}
                          >
                            <Plus size={18} />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Medical Conditions Section */}
                <div className="glass-card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Medical Conditions</h3>
                  </div>

                  {/* No Known Conditions toggle card */}
                  <div
                    onClick={() => {
                      if (saving) return;
                      const nextVal = !vault.noKnownConditions;
                      const updated = { ...vault, noKnownConditions: nextVal, conditions: nextVal ? [] : vault.conditions };
                      setVault(updated);
                      saveVault(updated);
                    }}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '14px', 
                      cursor: saving ? 'default' : 'pointer', 
                      padding: '16px 20px', 
                      backgroundColor: vault.noKnownConditions ? 'rgba(46, 204, 113, 0.08)' : 'var(--bg-color)', 
                      borderRadius: '12px', 
                      border: `2.5px solid ${vault.noKnownConditions ? 'var(--accent-color)' : 'var(--border-color)'}`, 
                      marginBottom: '16px', 
                      transition: 'all 0.2s ease',
                      userSelect: 'none',
                      pointerEvents: saving ? 'none' : 'auto',
                      opacity: saving ? 0.6 : 1
                    }}
                  >
                    <div style={{ 
                      width: '22px', 
                      height: '22px', 
                      borderRadius: '50%', 
                      border: `2px solid ${vault.noKnownConditions ? 'var(--accent-color)' : 'var(--text-light)'}`, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      backgroundColor: vault.noKnownConditions ? 'var(--accent-color)' : 'transparent',
                      color: 'white',
                      transition: 'all 0.2s ease',
                      flexShrink: 0
                    }}>
                      {vault.noKnownConditions && <CheckCircle size={14} color="white" />}
                    </div>
                    <div>
                      <strong style={{ fontSize: '15px', color: vault.noKnownConditions ? 'var(--accent-color)' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        No Known Medical Conditions {vault.noKnownConditions && '✅'}
                      </strong>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Check this if the patient has no diagnosed chronic or acute conditions
                      </p>
                    </div>
                  </div>

                  {/* Conditions list or empty state */}
                  {!vault.noKnownConditions && (
                    <>
                      {vault.conditions.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '24px', backgroundColor: 'var(--bg-color)', borderRadius: '8px', marginBottom: '16px', border: '1.5px dashed var(--border-color)' }}>
                          <Heart size={28} color="var(--text-light)" style={{ margin: '0 auto 8px auto' }} />
                          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '600' }}>No conditions added yet</p>
                          <p style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '4px' }}>Add a diagnosed condition below, or check "No Known Conditions" above</p>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                          {vault.conditions.map((condition: any, index: number) => (
                            <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: 'var(--bg-color)', borderRadius: '8px', borderLeft: `3px solid ${condition.status === 'Active' ? 'var(--primary-color)' : 'var(--border-color)'}` }}>
                              <div>
                                <strong>{condition.name}</strong>
                                {condition.dateDiagnosed && <span style={{ color: 'var(--text-light)', fontSize: '13px', marginLeft: '10px' }}>Diagnosed: {condition.dateDiagnosed}</span>}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span className={`badge badge-${condition.status.toLowerCase()}`}>{condition.status}</span>
                                <button onClick={() => handleRemoveCondition(index)} style={{ border: 'none', background: 'none', color: 'var(--danger-color)', cursor: 'pointer' }}><Trash2 size={16} /></button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add condition form */}
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                        <p style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '14px' }}>Add a Medical Condition</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', alignItems: 'end' }}>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Condition Name</label>
                            <input type="text" placeholder="e.g. Asthma, High Blood Pressure" value={newCondition.name} onChange={(e) => setNewCondition({ ...newCondition, name: e.target.value })} className="form-input" />
                          </div>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Diagnosis Date (Optional)</label>
                            <input type="date" value={newCondition.dateDiagnosed} onChange={(e) => setNewCondition({ ...newCondition, dateDiagnosed: e.target.value })} className="form-input" />
                          </div>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Status</label>
                            <select value={newCondition.status} onChange={(e) => setNewCondition({ ...newCondition, status: e.target.value as any })} className="form-select">
                              <option value="Active">Active (Ongoing)</option>
                              <option value="Resolved">Resolved (Healed)</option>
                            </select>
                          </div>
                          <button 
                            onClick={handleAddCondition} 
                            className="btn btn-primary" 
                            style={{ height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '0 16px' }}
                          >
                            <Plus size={18} />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>

              </div>
            )}

            {/* TAB 3: Meds & Docs */}
            {activeTab === 'meds' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                
                {/* Medications */}
                <div>
                  <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Active Medications</h3>

                  {/* No Known Medications toggle card */}
                  <div
                    onClick={() => {
                      if (saving) return;
                      const nextVal = !vault.noKnownMedications;
                      const updated = { ...vault, noKnownMedications: nextVal, medications: nextVal ? [] : vault.medications };
                      setVault(updated);
                      saveVault(updated);
                    }}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '14px', 
                      cursor: saving ? 'default' : 'pointer', 
                      padding: '16px 20px', 
                      backgroundColor: vault.noKnownMedications ? 'rgba(46, 204, 113, 0.08)' : 'var(--bg-color)', 
                      borderRadius: '12px', 
                      border: `2.5px solid ${vault.noKnownMedications ? 'var(--accent-color)' : 'var(--border-color)'}`, 
                      marginBottom: '16px', 
                      transition: 'all 0.2s ease',
                      userSelect: 'none',
                      pointerEvents: saving ? 'none' : 'auto',
                      opacity: saving ? 0.6 : 1
                    }}
                  >
                    <div style={{ 
                      width: '22px', 
                      height: '22px', 
                      borderRadius: '50%', 
                      border: `2px solid ${vault.noKnownMedications ? 'var(--accent-color)' : 'var(--text-light)'}`, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      backgroundColor: vault.noKnownMedications ? 'var(--accent-color)' : 'transparent',
                      color: 'white',
                      transition: 'all 0.2s ease',
                      flexShrink: 0
                    }}>
                      {vault.noKnownMedications && <CheckCircle size={14} color="white" />}
                    </div>
                    <div>
                      <strong style={{ fontSize: '15px', color: vault.noKnownMedications ? 'var(--accent-color)' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        No Known Medications {vault.noKnownMedications && '✅'}
                      </strong>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Check this if the patient takes no prescription or over-the-counter medications
                      </p>
                    </div>
                  </div>

                  {!vault.noKnownMedications && (
                    <>
                      {vault.medications.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '24px', backgroundColor: 'var(--bg-color)', borderRadius: '8px', marginBottom: '16px', border: '1.5px dashed var(--border-color)' }}>
                          <HeartPulse size={28} color="var(--text-light)" style={{ margin: '0 auto 8px auto' }} />
                          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '600' }}>No active medications listed</p>
                          <p style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '4px' }}>Add active prescriptions below, or check "No Known Medications" above</p>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                          {vault.medications.map((med: any, index: number) => (
                            <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: 'var(--bg-color)', borderRadius: '8px', borderLeft: '3px solid var(--secondary-color)' }}>
                              <div>
                                <strong>{med.name}</strong>
                                <span style={{ color: 'var(--text-light)', fontSize: '13px', marginLeft: '10px' }}>{med.dosage} — {med.frequency}</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>Started: {med.dateStarted}</span>
                                <button onClick={() => handleRemoveMedication(index)} style={{ border: 'none', background: 'none', color: 'var(--danger-color)', cursor: 'pointer' }}><Trash2 size={16} /></button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add form */}
                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                        <p style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '14px' }}>Add a Medication</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', alignItems: 'end' }}>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Medicine Name</label>
                            <input type="text" placeholder="e.g. Paracetamol, Albuterol" value={newMed.name} onChange={(e) => setNewMed({ ...newMed, name: e.target.value })} className="form-input" />
                          </div>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Dosage (How much?)</label>
                            <input type="text" placeholder="e.g. 1 tablet, 500mg, 2 puffs" value={newMed.dosage} onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })} className="form-input" />
                          </div>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Frequency (How often?)</label>
                            <input type="text" placeholder="e.g. Once a day, every 4 hours" value={newMed.frequency} onChange={(e) => setNewMed({ ...newMed, frequency: e.target.value })} className="form-input" />
                          </div>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Start Date (Optional)</label>
                            <input type="date" value={newMed.dateStarted} onChange={(e) => setNewMed({ ...newMed, dateStarted: e.target.value })} className="form-input" />
                          </div>
                          <button 
                            onClick={handleAddMedication} 
                            className="btn btn-primary" 
                            style={{ height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '0 16px' }}
                          >
                            <Plus size={18} />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Documents (Mock uploads) */}
                <div style={{ marginTop: '20px', borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
                  <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Medical Documents & Clinical Notes</h3>
                  {vault.documents.length === 0 ? (
                    <div style={{ color: 'var(--text-light)', fontSize: '14px', fontStyle: 'italic', marginBottom: '20px' }}>No clinical reports or notes attached to your vault. Add one below.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                      {vault.documents.map((doc: any) => (
                        <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', padding: '16px', backgroundColor: 'var(--bg-color)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                          <div style={{ display: 'flex', gap: '12px' }}>
                            <FileText size={24} color="var(--primary-color)" style={{ flexShrink: 0, marginTop: '2px' }} />
                            <div>
                              <strong style={{ display: 'block', color: 'var(--text-primary)' }}>{doc.name}</strong>
                              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>{doc.contentSummary}</span>
                              {doc.fileName && (
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
                                  <span style={{ fontSize: '11px', background: '#e2e8f0', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '4px', border: '1px solid #cbd5e1', fontWeight: '500' }}>
                                    📎 {doc.fileName} ({doc.fileSize})
                                  </span>
                                  {doc.fileData && (
                                    <a 
                                      href={doc.fileData} 
                                      download={doc.fileName} 
                                      style={{ fontSize: '11px', color: 'var(--primary-color)', textDecoration: 'underline', fontWeight: 'bold' }}
                                    >
                                      Download
                                    </a>
                                  )}
                                </div>
                              )}
                              <span style={{ fontSize: '11px', color: 'var(--text-light)', display: 'block', marginTop: '4px' }}>Added: {doc.dateUploaded}</span>
                            </div>
                          </div>
                          <button onClick={() => handleRemoveDocument(doc.id)} style={{ border: 'none', background: 'none', color: 'var(--danger-color)', cursor: 'pointer', padding: '4px' }}><Trash2 size={16} /></button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Multi-file upload zone */}
                  <div style={{ backgroundColor: 'var(--bg-color)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', position: 'relative' }}>
                    <p style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>Upload Medical Reports</p>
                    <p style={{ fontSize: '12px', color: 'var(--text-light)', marginBottom: '16px' }}>Select one or multiple files — names and details are read automatically from the files.</p>

                    {/* Drop zone */}
                    <div
                      onClick={() => document.getElementById('report-file-input')?.click()}
                      style={{
                        border: '2px dashed var(--secondary-color)',
                        borderRadius: '10px',
                        padding: '32px 20px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        backgroundColor: 'var(--card-solid)',
                        transition: 'border-color 0.2s, background 0.2s',
                        marginBottom: selectedFiles.length > 0 ? '16px' : '0'
                      }}
                    >
                      <input
                        type="file"
                        id="report-file-input"
                        multiple
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                        accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx"
                      />
                      <FileText size={36} color="var(--secondary-color)" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                      <span style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', display: 'block' }}>Click to select files</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-light)', display: 'block', marginTop: '6px' }}>PDF, Image, Word — you can select multiple at once</span>
                    </div>

                    {/* Queue of selected files */}
                    {selectedFiles.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                        <p style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                          {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} ready to upload:
                        </p>
                        {selectedFiles.map((file, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', backgroundColor: 'var(--card-solid)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <FileText size={18} color="var(--primary-color)" />
                              <div>
                                <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', display: 'block' }}>{file.name}</span>
                                <span style={{ fontSize: '11px', color: 'var(--text-light)' }}>{(file.size / 1024).toFixed(1)} KB • {file.type || 'Unknown'}</span>
                              </div>
                            </div>
                            <button
                              onClick={() => setSelectedFiles(prev => prev.filter((_, i) => i !== idx))}
                              style={{ border: 'none', background: 'none', color: 'var(--danger-color)', cursor: 'pointer', padding: '4px' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}

                        {/* Upload button */}
                        <button
                          onClick={handleAddDocument}
                          className="btn btn-primary"
                          style={{ marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '44px' }}
                        >
                          <Save size={18} />
                          <span>Upload {selectedFiles.length} File{selectedFiles.length > 1 ? 's' : ''} to Vault</span>
                        </button>
                      </div>
                    )}

                    {/* Progress bar overlay */}
                    {uploadProgress !== null && (
                      <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(255,255,255,0.97)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', zIndex: 10 }}>
                        <FileText size={32} color="var(--primary-color)" style={{ marginBottom: '12px' }} />
                        <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--primary-color)', marginBottom: '12px' }}>
                          Securing files... {uploadProgress}%
                        </span>
                        <div style={{ width: '70%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ width: `${uploadProgress}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary-color), var(--accent-color))', borderRadius: '4px', transition: 'width 0.1s ease' }} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: Emergency Contacts */}
            {activeTab === 'contacts' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                {/* Patient Home Address Section */}
                <div style={{ backgroundColor: 'var(--bg-color)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    📍 Patient Home Address
                  </h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-light)', margin: 0 }}>
                    This address will be printed on your emergency card to assist responders.
                  </p>
                  <div className="form-group" style={{ margin: 0 }}>
                    <input
                      type="text"
                      placeholder="e.g. Your Street Address Here, Singapore, 2222"
                      value={addressVal}
                      onChange={(e) => {
                        setAddressVal(e.target.value);
                        setVault({ ...vault, address: e.target.value });
                      }}
                      onBlur={(e) => {
                        const updatedVault = { ...vault, address: e.target.value };
                        saveVault(updatedVault);
                      }}
                      className="form-input"
                    />
                  </div>
                </div>

                {/* Header */}
                <div>
                  <h3 style={{ fontSize: '18px', marginBottom: '6px' }}>In Case of Emergency (ICE) Contacts</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-light)' }}>
                    Doctors will call these people in an emergency. Add your <strong>Primary contact</strong> first — they will be called first. Add <strong>Backup contacts</strong> for when the primary doesn't answer.
                  </p>
                </div>

                {/* Contact list */}
                {vault.emergencyContacts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '32px', backgroundColor: 'var(--bg-color)', borderRadius: '12px', border: '1.5px dashed var(--border-color)' }}>
                    <Activity size={32} color="var(--text-light)" style={{ margin: '0 auto 12px auto', display: 'block' }} />
                    <p style={{ fontSize: '15px', color: 'var(--text-secondary)', fontWeight: '600', marginBottom: '4px' }}>No emergency contacts yet</p>
                    <p style={{ fontSize: '13px', color: 'var(--text-light)' }}>Add at least one Primary contact below so doctors can reach your family in an emergency.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {/* Primary contacts */}
                    {vault.emergencyContacts.filter((c: any) => c.isPrimary).length > 0 && (
                      <div>
                        <p style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-color)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                          🟢 Primary Contact — Called First
                        </p>
                        {vault.emergencyContacts
                          .map((c: any, i: number) => ({ ...c, originalIndex: i }))
                          .filter((c: any) => c.isPrimary)
                          .map((contact: any) => (
                            <div key={contact.originalIndex} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', backgroundColor: 'rgba(46, 204, 113, 0.06)', borderRadius: '10px', border: '1.5px solid rgba(46,204,113,0.3)', marginBottom: '6px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--accent-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '15px', flexShrink: 0 }}>
                                  {contact.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <strong style={{ color: 'var(--text-primary)', fontSize: '15px' }}>{contact.name}</strong>
                                  <span style={{ color: 'var(--text-secondary)', fontSize: '13px', marginLeft: '8px' }}>({contact.relationship})</span>
                                  <div style={{ fontSize: '14px', color: 'var(--primary-color)', fontWeight: '600', marginTop: '2px' }}>{contact.phone}</div>
                                </div>
                              </div>
                              <button onClick={() => handleRemoveContact(contact.originalIndex)} style={{ border: 'none', background: 'none', color: 'var(--danger-color)', cursor: 'pointer', padding: '6px' }}><Trash2 size={16} /></button>
                            </div>
                          ))}
                      </div>
                    )}

                    {/* Backup contacts */}
                    {vault.emergencyContacts.filter((c: any) => !c.isPrimary).length > 0 && (
                      <div>
                        <p style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                          🔵 Backup Contacts — Called if Primary Doesn't Answer
                        </p>
                        {vault.emergencyContacts
                          .map((c: any, i: number) => ({ ...c, originalIndex: i }))
                          .filter((c: any) => !c.isPrimary)
                          .map((contact: any) => (
                            <div key={contact.originalIndex} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', backgroundColor: 'var(--bg-color)', borderRadius: '10px', border: '1px solid var(--border-color)', marginBottom: '6px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--secondary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '15px', flexShrink: 0 }}>
                                  {contact.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <strong style={{ color: 'var(--text-primary)', fontSize: '15px' }}>{contact.name}</strong>
                                  <span style={{ color: 'var(--text-secondary)', fontSize: '13px', marginLeft: '8px' }}>({contact.relationship})</span>
                                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '2px' }}>{contact.phone}</div>
                                </div>
                              </div>
                              <button onClick={() => handleRemoveContact(contact.originalIndex)} style={{ border: 'none', background: 'none', color: 'var(--danger-color)', cursor: 'pointer', padding: '6px' }}><Trash2 size={16} /></button>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Add contact form */}
                <div style={{ backgroundColor: 'var(--bg-color)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <p style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px' }}>Add a Contact</p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Full Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Ramya, John"
                        value={newContact.name}
                        onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                        className="form-input"
                      />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Relationship</label>
                      <input
                        type="text"
                        placeholder="e.g. Mother, Spouse, Friend"
                        value={newContact.relationship}
                        onChange={(e) => setNewContact({ ...newContact, relationship: e.target.value })}
                        className="form-input"
                      />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" style={{ fontSize: '13px', marginBottom: '6px' }}>Phone Number</label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 98765 43210"
                        value={newContact.phone}
                        onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                        className="form-input"
                      />
                    </div>
                  </div>

                  {/* Primary / Backup toggle */}
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                    <div
                      onClick={() => setNewContact({ ...newContact, isPrimary: true })}
                      style={{
                        flex: 1, padding: '12px 16px', borderRadius: '10px', cursor: 'pointer', border: `2px solid ${newContact.isPrimary ? 'var(--accent-color)' : 'var(--border-color)'}`,
                        backgroundColor: newContact.isPrimary ? 'rgba(46,204,113,0.08)' : 'white', transition: 'all 0.2s', userSelect: 'none'
                      }}
                    >
                      <div style={{ fontSize: '14px', fontWeight: '700', color: newContact.isPrimary ? 'var(--accent-color)' : 'var(--text-primary)' }}>🟢 Primary Contact</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '2px' }}>Called first in an emergency</div>
                    </div>
                    <div
                      onClick={() => setNewContact({ ...newContact, isPrimary: false })}
                      style={{
                        flex: 1, padding: '12px 16px', borderRadius: '10px', cursor: 'pointer', border: `2px solid ${!newContact.isPrimary ? 'var(--primary-color)' : 'var(--border-color)'}`,
                        backgroundColor: !newContact.isPrimary ? 'rgba(15,76,129,0.06)' : 'white', transition: 'all 0.2s', userSelect: 'none'
                      }}
                    >
                      <div style={{ fontSize: '14px', fontWeight: '700', color: !newContact.isPrimary ? 'var(--primary-color)' : 'var(--text-primary)' }}>🔵 Backup Contact</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '2px' }}>Called if primary doesn't answer</div>
                    </div>
                  </div>

                  <button onClick={handleAddContact} className="btn btn-primary" style={{ width: '100%', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <Plus size={18} />
                    <span>Add {newContact.isPrimary ? 'Primary' : 'Backup'} Contact</span>
                  </button>
                </div>

              </div>
            )}

            {/* TAB 5: Audit Trail */}
            {activeTab === 'audits' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                  <h3 style={{ fontSize: '18px', margin: 0 }}>Access History</h3>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {audits.length > 0 && (
                      <>
                        <button 
                          onClick={handleExportCSV}
                          style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '6px', 
                            fontSize: '13px', 
                            padding: '8px 14px', 
                            backgroundColor: '#27ae60', 
                            color: 'white', 
                            border: 'none', 
                            borderRadius: '6px', 
                            fontWeight: 'bold', 
                            cursor: 'pointer' 
                          }}
                        >
                          📊 Export to Excel (CSV)
                        </button>
                        <button 
                          type="button"
                          onClick={async () => {
                            if (!confirm('Clear all access history? This cannot be undone.')) return;
                            await fetch('/api/patient/audit', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
                            setAudits([]);
                          }}
                          style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '6px', 
                            fontSize: '13px', 
                            padding: '8px 14px', 
                            backgroundColor: 'var(--danger-color)', 
                            color: 'white', 
                            border: 'none', 
                            borderRadius: '6px', 
                            fontWeight: 'bold', 
                            cursor: 'pointer' 
                          }}
                        >
                          🗑️ Clear All
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-light)', marginBottom: '20px' }}>
                  Every time a doctor or you view your medical record, it is logged here with the time and reason.
                </p>

                {audits.length === 0 ? (
                  <div style={{ color: 'var(--text-light)', fontSize: '14px', fontStyle: 'italic' }}>No access records found. Your profile has not been accessed.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '600px', overflowY: 'auto', paddingRight: '4px' }}>
                    {audits.map((audit: any) => (
                      <div 
                        key={audit.id} 
                        style={{ 
                          border: '1px solid var(--border-color)', 
                          borderRadius: '8px', 
                          padding: '16px',
                          borderLeft: audit.action.includes('Level 2') ? '4px solid var(--danger-color)' : '4px solid var(--primary-color)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'flex-start' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                            <span style={{ fontWeight: '700', fontSize: '14px' }}>{audit.action}</span>
                            <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>{new Date(audit.timestamp).toLocaleString()}</span>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch('/api/patient/audit', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ auditId: audit.id }) });
                              setAudits((prev: any[]) => prev.filter((a: any) => a.id !== audit.id));
                            }}
                            title="Remove this entry"
                            style={{
                              background: 'none',
                              border: '1px solid var(--border-color)',
                              borderRadius: '4px',
                              color: 'var(--text-light)',
                              cursor: 'pointer',
                              fontSize: '12px',
                              padding: '2px 8px',
                              lineHeight: '1.5',
                              flexShrink: 0
                            }}
                          >
                            ✕ Remove
                          </button>
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                          {audit.details}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-light)', marginTop: '4px' }}>
                          Responder: <strong>{audit.doctorName}</strong> | License/ID: <strong>{audit.doctorLicense}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Completeness Tracker & Wallet Card Generator */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', position: 'sticky', top: '90px' }}>
          
          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <QrCodeIcon size={18} /> Secure Emergency ID
            </h3>
            
            {!isCardGenerated ? (
              <div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.4' }}>
                  Complete your health profile to generate a cryptographically signed emergency wallet card. 
                </p>

                {/* Profile Completeness Checklist */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: 'var(--bg-color)', padding: '16px', borderRadius: '10px', border: '1px solid var(--border-color)', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: '700' }}>Completeness Tracker</span>
                    <span style={{ fontSize: '13px', fontWeight: '800', color: completenessPercentage === 100 ? 'var(--accent-color)' : 'var(--primary-color)' }}>
                      {completenessPercentage}%
                    </span>
                  </div>
                  
                  {/* Progress Bar */}
                  <div style={{ width: '100%', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', overflow: 'hidden', marginBottom: '10px' }}>
                    <div 
                      style={{ 
                        width: `${completenessPercentage}%`, 
                        height: '100%', 
                        backgroundColor: completenessPercentage === 100 ? 'var(--accent-color)' : 'var(--primary-color)',
                        borderRadius: '3px',
                        transition: 'width 0.4s ease' 
                      }} 
                    />
                  </div>

                  {/* Checklist Items */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {profileChecks.map((check) => (
                      <div key={check.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                        <div style={{ color: check.done ? 'var(--accent-color)' : 'var(--text-light)', display: 'flex', alignItems: 'center' }}>
                          <CheckCircle size={14} style={{ fill: check.done ? 'rgba(46,204,113,0.1)' : 'transparent' }} />
                        </div>
                        <span style={{ color: check.done ? 'var(--text-primary)' : 'var(--text-light)', fontWeight: check.done ? '500' : 'normal' }}>
                          {check.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Generation steps simulator */}
                {generationStep !== 'idle' ? (
                  <div style={{ textAlign: 'center', padding: '16px 0' }}>
                    <div style={{ width: '32px', height: '32px', border: '3px solid var(--border-color)', borderTopColor: 'var(--accent-color)', borderRadius: '50%', animation: 'dash 1s linear infinite', margin: '0 auto 12px auto' }} />
                    <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--primary-color)', display: 'block', marginBottom: '8px' }}>
                      {generationStep === 'encrypting' && '🔒 Encrypting Vault Signatures...'}
                      {generationStep === 'registering' && '📡 Registering Clinical Gateway...'}
                      {generationStep === 'signing' && '✍️ Signing QR Credentials...'}
                    </span>
                    <div style={{ width: '80%', height: '4px', backgroundColor: '#e2e8f0', borderRadius: '2px', overflow: 'hidden', margin: '0 auto' }}>
                      <div style={{ width: `${generationProgress}%`, height: '100%', backgroundColor: 'var(--accent-color)', transition: 'width 0.3s ease' }} />
                    </div>
                  </div>
                ) : (
                  <button 
                    onClick={handleGenerateCard}
                    className="btn btn-primary" 
                    style={{ 
                      width: '100%', 
                      height: '46px',
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      gap: '8px',
                      backgroundColor: completenessPercentage === 100 ? 'var(--accent-color)' : '#94a3b8',
                      cursor: completenessPercentage === 100 ? 'pointer' : 'not-allowed',
                      boxShadow: completenessPercentage === 100 ? '0 4px 14px rgba(46, 204, 113, 0.3)' : 'none'
                    }}
                    disabled={completenessPercentage < 100}
                  >
                    <Save size={18} />
                    <span>Generate Emergency QR Card</span>
                  </button>
                )}
                
                {completenessPercentage < 100 && (
                  <p style={{ fontSize: '11px', color: 'var(--danger-color)', marginTop: '10px', textAlign: 'center', fontWeight: '600' }}>
                    ⚠️ Complete all profile tracker steps to generate your card.
                  </p>
                )}
              </div>
            ) : (
              <div>
                {/* ✅ Success badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', padding: '10px 14px', backgroundColor: 'rgba(46,204,113,0.08)', borderRadius: '10px', border: '1px solid rgba(46,204,113,0.25)' }}>
                  <CheckCircle size={18} color="var(--accent-color)" />
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: '700', color: 'var(--accent-color)', margin: 0 }}>Emergency QR Generated</p>
                    <p style={{ fontSize: '11px', color: 'var(--text-light)', margin: 0 }}>Scan this QR to view your full medical profile</p>
                  </div>
                </div>
 
                {/* Large Scannable QR Code */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', backgroundColor: '#ffffff', border: '1.5px solid var(--border-color)', borderRadius: '6px', padding: '16px', marginBottom: '14px', textAlign: 'center' }}>
                  {qrCodeUrl ? (
                    <img src={qrCodeUrl} alt="Emergency QR Code" style={{ width: '130px', height: '130px', display: 'block' }} />
                  ) : (
                    <div style={{ width: '130px', height: '130px', backgroundColor: '#f1f5f9', borderRadius: '4px' }} />
                  )}
                  <p style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-secondary)', marginTop: '8px', letterSpacing: '0.05em', textTransform: 'uppercase', fontFamily: 'ui-monospace, monospace' }}>SCAN IN EMERGENCY</p>
                  {tunnelUrl ? (
                    <a 
                      href={`${tunnelUrl}/emergency/${user?.id}`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      style={{ fontSize: '11px', color: 'var(--accent-color)', marginTop: '2px', textDecoration: 'underline', fontWeight: '600' }}
                    >
                      Open Link
                    </a>
                  ) : (
                    <span style={{ fontSize: '10px', color: 'var(--text-light)', marginTop: '2px' }}>Local Server Mode</span>
                  )}
                </div>

                {/* High-Fidelity Card Preview Mockup */}
                <div style={{
                  width: '100%',
                  height: '190px',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  color: '#1b294a',
                  border: '1.5px solid #e2e8f0',
                  position: 'relative',
                  overflow: 'hidden',
                  boxSizing: 'border-box',
                  display: 'flex',
                  marginBottom: '12px'
                }}>
                  {/* Teal indicator strip */}
                  <div style={{ position: 'absolute', top: '25px', right: 0, width: '4px', height: '30px', backgroundColor: '#139499', borderTopLeftRadius: '4px', borderBottomLeftRadius: '4px' }} />
                  
                  {/* Bottom strip */}
                  <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100px', height: '18px', backgroundColor: '#139499', clipPath: 'polygon(0 0, 100px 0, 95px 100%, 0 100%)', display: 'flex', alignItems: 'center', paddingLeft: '10px' }}>
                    <span style={{ color: 'white', fontSize: '5.5px', fontFamily: 'monospace' }}>lifevault.com</span>
                  </div>
                  <div style={{ position: 'absolute', bottom: 0, left: '95px', width: 'calc(100% - 95px)', height: '18px', backgroundColor: '#1b294a' }} />

                  {/* Left Column: Logo & QR Code */}
                  <div style={{ width: '95px', display: 'flex', flexDirection: 'column', alignItems: 'center', borderRight: '1px dotted #cbd5e1', padding: '12px 6px', boxSizing: 'border-box' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '3px', alignSelf: 'flex-start' }}>
                      <div style={{ display: 'flex', width: '10px', height: '10px', position: 'relative' }}>
                        <div style={{ position: 'absolute', left: '3.5px', top: 0, width: '3px', height: '10px', border: '0.8px solid #139499', borderRadius: '1px' }} />
                        <div style={{ position: 'absolute', left: 0, top: '3.5px', width: '10px', height: '3px', border: '0.8px solid #139499', borderRadius: '1px' }} />
                      </div>
                      <span style={{ fontSize: '7.5px', fontWeight: 'bold', color: '#1b294a' }}>LifeVault</span>
                    </div>
                    
                    <div style={{ backgroundColor: '#f1f5f9', padding: '3px', borderRadius: '3px', marginTop: '14px' }}>
                      {qrCodeUrl ? (
                        <img src={qrCodeUrl} alt="Emergency QR Code" style={{ width: '42px', height: '42px', display: 'block' }} />
                      ) : (
                        <div style={{ width: '42px', height: '42px', backgroundColor: '#e2e8f0' }} />
                      )}
                    </div>
                    <span style={{ fontSize: '4.5px', color: '#64748b', fontWeight: 'bold', marginTop: '3px' }}>SCAN IN EMERGENCY</span>
                  </div>

                  {/* Right Column: Vitals Details */}
                  <div style={{ flex: 1, padding: '12px', display: 'flex', flexDirection: 'column', gap: '5px', textAlign: 'left', boxSizing: 'border-box' }}>
                    <div>
                      <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#1b294a', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '150px' }}>
                        {user?.name?.toUpperCase()}
                      </h4>
                      <span style={{ fontSize: '6px', fontWeight: 'bold', color: '#139499', fontFamily: 'monospace' }}>
                        EMERGENCY ID: {user?.id?.substring(4, 12).toUpperCase()}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginTop: '2px' }}>
                      <span style={{ fontSize: '6px', color: '#1b294a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '150px' }}>
                        📞 ICE Primary: {vault.emergencyContacts.length > 0 ? `${vault.emergencyContacts[0].name}: ${vault.emergencyContacts[0].phone}` : 'None listed'}
                      </span>
                      <span style={{ fontSize: '6px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '150px' }}>
                        📞 ICE Secondary: {vault.emergencyContacts.length > 1 ? `${vault.emergencyContacts[1].name}: ${vault.emergencyContacts[1].phone}` : 'None listed'}
                      </span>
                      <span style={{ fontSize: '6px', color: '#1b294a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '150px' }}>
                        📍 Address: {vault.address || 'No address listed'}
                      </span>
                      {/* Status line removed */}
                    </div>
                  </div>
                </div>

                {/* Secure Cryptographic State Alert */}
                <div style={{ padding: '10px 12px', backgroundColor: 'var(--primary-light)', borderRadius: '4px', border: '1px solid var(--border-color)', marginBottom: '14px', textAlign: 'left' }}>
                  <p style={{ fontSize: '10.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.4' }}>
                    Profiles remain locked under secure cryptographic state until active provider authorization.
                  </p>
                </div>

                {/* Download and Reset Controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button 
                    onClick={handleDownloadCard} 
                    style={{ 
                      width: '100%', 
                      padding: '12px', 
                      borderRadius: '8px', 
                      border: 'none', 
                      backgroundColor: 'var(--primary-color)', 
                      color: 'white', 
                      fontSize: '14px', 
                      fontWeight: '700', 
                      cursor: 'pointer', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      gap: '8px',
                      boxShadow: '0 4px 12px rgba(79, 70, 229, 0.2)'
                    }}
                  >
                    <span>📥 Download Emergency Card</span>
                  </button>

                  <button 
                    onClick={() => {
                      setIsCardGenerated(false);
                      setGenerationStep('idle');
                    }} 
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'transparent', color: 'var(--text-secondary)', fontSize: '13px', cursor: 'pointer', fontWeight: '500' }}
                  >
                    ↩ Regenerate QR
                  </button>
                </div>

                {/* Printable Wallet Card Container (Only visible during printing via CSS) */}
                <div className="print-area">
                  <div className="wallet-card-print" style={{ 
                    width: '2.125in', 
                    height: '3.375in', 
                    border: '1.5px solid #4f46e5', 
                    borderRadius: '10px', 
                    backgroundColor: '#ffffff', 
                    color: '#0f172a',
                    padding: '0', 
                    boxSizing: 'border-box',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    {/* 1. Left Slate Polygon Background */}
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      backgroundColor: '#0f172a',
                      clipPath: 'polygon(0 0, 145px 0, 55px 100%, 0 100%)',
                      zIndex: 1
                    }} />

                    {/* 2. Ribbon 1 (Light Gray) */}
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      backgroundColor: '#e2e8f0',
                      clipPath: 'polygon(145px 0, 160px 0, 70px 100%, 55px 100%)',
                      zIndex: 2
                    }} />

                    {/* 3. Ribbon 2 (Cyan) */}
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      backgroundColor: '#0ea5e9',
                      clipPath: 'polygon(160px 0, 175px 0, 85px 100%, 70px 100%)',
                      zIndex: 3
                    }} />

                    {/* 4. Left content layer (Above backgrounds) */}
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '2.125in',
                      height: '3.375in',
                      zIndex: 10,
                      display: 'flex',
                      boxSizing: 'border-box',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      padding: '16px 14px'
                    }}>
                      {/* Top left name area */}
                      <div style={{ color: 'white' }}>
                        <div style={{ fontSize: '12px', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name.toUpperCase()}</div>
                        <div style={{ fontSize: '5.5px', fontWeight: '800', color: '#0ea5e9', marginTop: '1px' }}>LIFEVAULT PATIENT</div>
                      </div>

                      {/* Contacts stack */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', color: 'white', marginTop: 'auto', marginBottom: 'auto' }}>
                        {/* Contact 1 */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <div style={{ backgroundColor: '#0ea5e9', width: '10px', height: '10px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5px', flexShrink: 0 }}>📞</div>
                          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span style={{ fontSize: '3.5px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Primary ICE</span>
                            <span style={{ fontSize: '6px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '58px' }}>
                              {vault.emergencyContacts.length > 0 ? vault.emergencyContacts[0].phone : 'None'}
                            </span>
                          </div>
                        </div>

                        {/* Contact 2 */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <div style={{ backgroundColor: '#0ea5e9', width: '10px', height: '10px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5px', flexShrink: 0 }}>📞</div>
                          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span style={{ fontSize: '3.5px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Secondary ICE</span>
                            <span style={{ fontSize: '6px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '58px' }}>
                              {vault.emergencyContacts.length > 1 ? vault.emergencyContacts[1].phone : 'None'}
                            </span>
                          </div>
                        </div>

                        {/* ID */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <div style={{ backgroundColor: '#0ea5e9', width: '10px', height: '10px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5px', flexShrink: 0 }}>🔒</div>
                          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span style={{ fontSize: '3.5px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Medical ID</span>
                            <span style={{ fontSize: '6px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '58px' }}>
                              {user?.id.substring(4, 12).toUpperCase()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right white side contents */}
                      <div style={{
                        position: 'absolute',
                        top: '168px',
                        left: '125px',
                        width: '75px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        alignItems: 'center'
                      }}>
                        {/* Logo */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <div style={{ backgroundColor: '#4f46e5', width: '12px', height: '12px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '7px', fontWeight: 'bold', color: 'white' }}>H</div>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '9px', fontWeight: '800', color: '#0f172a', lineHeight: 1 }}>LifeVault</span>
                            <span style={{ fontSize: '3.5px', color: '#64748b', fontWeight: 'bold' }}>SECURE ID</span>
                          </div>
                        </div>

                        {/* QR Code */}
                        <div style={{ border: '1px solid #0ea5e9', padding: '1px', borderRadius: '3px', backgroundColor: 'white', marginTop: '6px' }}>
                          {qrCodeUrl && <img src={qrCodeUrl} alt="QR Code" style={{ width: '58px', height: '58px', display: 'block' }} />}
                        </div>
                        <span style={{ fontSize: '3.5px', color: '#64748b', fontWeight: '800', textAlign: 'center' }}>SCAN QR IN EMERGENCY</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* HIPAA Notice Info Box */}
          <div className="glass-card" style={{ padding: '20px', background: 'var(--primary-light)', border: '1px solid rgba(15, 76, 129, 0.12)' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <ShieldAlert size={20} color="var(--primary-color)" />
              <div style={{ fontSize: '12px', color: 'var(--primary-color)' }}>
                <strong>Data Privacy Compliance</strong>
                <p style={{ marginTop: '4px', lineHeight: '1.4' }}>
                  All medical information is local to your device and is not shared with third-party networks. Access reports in real-time on your audit panel.
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
