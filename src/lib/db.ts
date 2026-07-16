if (typeof globalThis.WebSocket === 'undefined') {
  globalThis.WebSocket = class {} as any;
}

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

// Define DB Types
export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'patient' | 'doctor';
  doctorLicense?: string;
}

export interface Allergy {
  name: string;
  severity: 'Mild' | 'Moderate' | 'Severe';
  notes?: string;
}

export interface Condition {
  name: string;
  dateDiagnosed: string;
  status: 'Active' | 'Resolved';
}

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  dateStarted: string;
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
  isPrimary: boolean;
}

export interface MedicalDocument {
  id: string;
  name: string;
  dateUploaded: string;
  contentSummary: string;
  fileName?: string;
  fileSize?: string;
  fileType?: string;
  fileData?: string;
}

export interface MedicalVault {
  patientId: string;
  bloodType: string;
  height: string;
  weight: string;
  gender?: string;
  organDonor: boolean;
  noKnownAllergies?: boolean;
  noKnownConditions?: boolean;
  noKnownMedications?: boolean;
  allergies: Allergy[];
  conditions: Condition[];
  medications: Medication[];
  emergencyContacts: EmergencyContact[];
  documents: MedicalDocument[];
  emergencyModeActive: boolean;
  address?: string;
}

export interface AuditLog {
  id: string;
  patientId: string;
  doctorName: string;
  doctorLicense: string;
  action: string;
  timestamp: string;
  details: string;
}

const DB_FILE = path.join(process.cwd(), 'src', 'lib', 'db.json');

const supabaseUrl = process.env.SUPABASE_URL && process.env.SUPABASE_URL !== 'your_project_url' 
  ? process.env.SUPABASE_URL 
  : 'https://placeholder.supabase.co';

const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY !== 'placeholder-key')
  ? process.env.SUPABASE_SERVICE_ROLE_KEY 
  : (process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_ANON_KEY !== 'your_anon_key' ? process.env.SUPABASE_ANON_KEY : 'placeholder-key');

export const supabase = createClient(supabaseUrl, supabaseKey);

function isSupabaseConfigured(): boolean {
  return !!(
    supabaseUrl &&
    supabaseUrl !== 'your_project_url' &&
    supabaseUrl !== 'https://placeholder.supabase.co' &&
    (
      (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY !== 'placeholder-key') ||
      (process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_ANON_KEY !== 'your_anon_key' && process.env.SUPABASE_ANON_KEY !== 'placeholder-key')
    )
  );
}

function readLocalDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      return { users: [], vaults: [], audits: [] };
    }
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    return { users: [], vaults: [], audits: [] };
  }
}

function writeLocalDb(data: any) {
  try {
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write local db:', err);
  }
}

// Convert base64 data URL to buffer for storage upload
function parseBase64DataUrl(dataUrl: string) {
  const matches = dataUrl.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return null;
  }
  return {
    contentType: matches[1],
    buffer: Buffer.from(matches[2], 'base64')
  };
}

async function uploadDocumentToStorage(patientId: string, doc: any) {
  if (!doc.fileData || !doc.fileData.startsWith('data:')) {
    return; // Already uploaded or not base64
  }

  const parsed = parseBase64DataUrl(doc.fileData);
  if (!parsed) return;

  const storagePath = `${patientId}/${doc.id}_${doc.fileName}`;

  try {
    // Ensure storage bucket is created
    try {
      await supabase.storage.createBucket('medical-reports', { public: true });
    } catch (e) {
      // Ignore creation error if bucket exists
    }

    // Upload to Supabase Storage
    const { error } = await supabase.storage
      .from('medical-reports')
      .upload(storagePath, parsed.buffer, {
        contentType: parsed.contentType,
        upsert: true
      });

    if (error) {
      console.error('Supabase storage upload error:', error);
      return;
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('medical-reports')
      .getPublicUrl(storagePath);

    doc.fileData = publicUrl;
  } catch (err) {
    console.error('Failed to upload document to Supabase:', err);
  }
}

// Object Mappers to map exact Supabase columns discovered from OpenAPI spec
function mapPatientRow(row: any): MedicalVault & User {
  const id = row.patient_id || row.id;
  const name = row.full_name || row.fullName || row.name || '';
  const email = row.email || '';
  const password = row.password || '';
  const bloodType = row.blood_group || row.bloodGroup || 'Unknown';
  const gender = row.gender || '';
  const address = row.address || '';
  const mobileNumber = row.mobile_number || row.mobileNumber || '';
  const iceContactName = row.ice_contact_name || '';
  const iceContactMobile = row.ice_contact_mobile || '';
  const qrCodeId = row.qr_code_id || row.qrCodeId || id;
  const docUrl = row.medical_report_url || '';

  const parseJson = (val: any) => {
    if (!val) return [];
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch (e) {
        return val.split(';').filter(Boolean).map((s: string) => ({ name: s.trim() }));
      }
    }
    return val;
  };

  const allergies = parseJson(row.allergies);
  const conditions = parseJson(row.medical_conditions || row.conditions);
  const medications = parseJson(row.current_medications || row.medications);

  let contacts = parseJson(row.emergency_contacts || row.emergencyContacts);
  if (contacts.length === 0 && (iceContactName || iceContactMobile)) {
    contacts.push({
      name: iceContactName || 'Emergency Contact',
      relationship: 'ICE Contact',
      phone: iceContactMobile || '',
      isPrimary: true
    });
  }

  const documents: MedicalDocument[] = [];
  if (docUrl) {
    if (docUrl.startsWith('[')) {
      try {
        const parsedDocs = JSON.parse(docUrl);
        documents.push(...parsedDocs);
      } catch (e) {
        documents.push({
          id: 'doc_1',
          name: 'Uploaded Medical Report',
          dateUploaded: new Date().toISOString().split('T')[0],
          contentSummary: 'Uploaded Medical Report file',
          fileName: docUrl.substring(docUrl.lastIndexOf('/') + 1) || 'report',
          fileData: docUrl
        });
      }
    } else {
      documents.push({
        id: 'doc_1',
        name: 'Uploaded Medical Report',
        dateUploaded: new Date().toISOString().split('T')[0],
        contentSummary: 'Uploaded Medical Report file',
        fileName: docUrl.substring(docUrl.lastIndexOf('/') + 1) || 'report',
        fileData: docUrl
      });
    }
  } else {
    // Fallback to local db.json documents if any exist (e.g. for simulation users)
    const localVault = readLocalDb().vaults.find((v: any) => v.patientId === id);
    if (localVault && localVault.documents && localVault.documents.length > 0) {
      documents.push(...localVault.documents);
    }
  }

  return {
    id,
    name,
    email,
    password,
    role: 'patient',
    patientId: id,
    bloodType,
    height: row.height || '—',
    weight: row.weight || '—',
    gender: row.gender || 'Unknown',
    organDonor: !!row.organ_donor || !!row.organDonor,
    noKnownAllergies: row.no_known_allergies !== undefined ? !!row.no_known_allergies : false,
    noKnownConditions: row.no_known_conditions !== undefined ? !!row.no_known_conditions : false,
    noKnownMedications: row.no_known_medications !== undefined ? !!row.no_known_medications : false,
    allergies,
    conditions,
    medications,
    emergencyContacts: contacts,
    documents,
    address,
    emergencyModeActive: true
  };
}

function mapPatientToRow(patient: any) {
  const primaryContact = patient.emergencyContacts?.find((c: any) => c.isPrimary) || patient.emergencyContacts?.[0];
  const docsJson = JSON.stringify(patient.documents || []);

  return {
    patient_id: patient.id,
    full_name: patient.name,
    email: patient.email || null,
    password: patient.password || null,
    gender: patient.gender || 'Unknown',
    blood_group: patient.bloodType || 'Unknown',
    address: patient.address || '',
    mobile_number: patient.mobileNumber || '',
    ice_contact_name: primaryContact ? primaryContact.name : '',
    ice_contact_mobile: primaryContact ? primaryContact.phone : '',
    allergies: patient.allergies || [],
    medical_conditions: patient.conditions || [],
    current_medications: patient.medications || [],
    medical_report_url: docsJson,
    qr_code_id: patient.qrCodeId || patient.id,
    no_known_allergies: !!patient.noKnownAllergies,
    no_known_conditions: !!patient.noKnownConditions,
    no_known_medications: !!patient.noKnownMedications,
    emergency_contacts: patient.emergencyContacts || [],
    height: patient.height || '—',
    weight: patient.weight || '—',
    organ_donor: !!patient.organDonor
  };
}

function mapDoctorRow(row: any): User {
  return {
    id: row.doctor_id || row.id,
    name: row.full_name || row.fullName || row.name || '',
    email: row.email || '',
    password: row.password || '',
    role: 'doctor',
    doctorLicense: row.doctor_id || row.id
  };
}

function mapDoctorToRow(user: User) {
  return {
    doctor_id: user.doctorLicense || user.id,
    full_name: user.name,
    email: user.email,
    password: user.password
  };
}

async function triggerCsvExports(): Promise<void> {
  try {
    const projectRoot = process.cwd();
    const escapeVal = (val: any) => {
      if (val === null || val === undefined) return '""';
      return `"${String(val).replace(/"/g, '""')}"`;
    };

    const users = await db.getUsers();
    const vaults = await db.getVaults();

    // 1. patients_export.csv
    const patients = users.filter(u => u.role === 'patient');
    const patientHeaders = [
      'Patient ID',
      'Full Name',
      'Email',
      'Blood Type',
      'Height',
      'Weight',
      'Organ Donor',
      'Gender',
      'Allergies',
      'Conditions',
      'Medications',
      'Emergency Contacts',
      'Home Address'
    ];
    const patientRows = patients.map(patient => {
      const vault = vaults.find(v => v.patientId === patient.id) || {};
      return [
        escapeVal(patient.id),
        escapeVal(patient.name),
        escapeVal(patient.email),
        escapeVal(vault.bloodType || '—'),
        escapeVal(vault.height || '—'),
        escapeVal(vault.weight || '—'),
        escapeVal(vault.organDonor ? 'Yes' : 'No'),
        escapeVal(vault.gender || '—'),
        escapeVal(vault.noKnownAllergies ? 'No Known Allergies' : (vault.allergies || []).map(a => `${a.name} (${a.severity})`).join('; ')),
        escapeVal(vault.noKnownConditions ? 'No Known Conditions' : (vault.conditions || []).map(c => `${c.name} [${c.status}]`).join('; ')),
        escapeVal(vault.noKnownMedications ? 'No Known Medications' : (vault.medications || []).map(m => `${m.name} ${m.dosage} (${m.frequency})`).join('; ')),
        escapeVal((vault.emergencyContacts || []).map(c => `${c.name} (${c.relationship}): ${c.phone}`).join('; ')),
        escapeVal(vault.address || '—')
      ];
    });
    const patientCsv = [patientHeaders.join(','), ...patientRows.map(r => r.join(','))].join('\n');
    fs.writeFileSync(path.join(projectRoot, 'patients_export.csv'), patientCsv, 'utf-8');

    // 2. doctors_export.csv
    const doctors = users.filter(u => u.role === 'doctor');
    const doctorHeaders = ['Doctor ID', 'Full Name', 'Email', 'Medical License / NPI'];
    const doctorRows = doctors.map(doctor => [
      escapeVal(doctor.id),
      escapeVal(doctor.name),
      escapeVal(doctor.email),
      escapeVal(doctor.doctorLicense || '—')
    ]);
    const doctorCsv = [doctorHeaders.join(','), ...doctorRows.map(r => r.join(','))].join('\n');
    fs.writeFileSync(path.join(projectRoot, 'doctors_export.csv'), doctorCsv, 'utf-8');

    // 3. patients_database.csv
    const patientDbHeaders = ['Patient ID', 'Name', 'Email', 'Password'];
    const patientDbRows = patients.map(p => [
      escapeVal(p.id),
      escapeVal(p.name),
      escapeVal(p.email),
      escapeVal(p.password || '')
    ]);
    const patientDbCsv = [patientDbHeaders.join(','), ...patientDbRows.map(r => r.join(','))].join('\n');
    fs.writeFileSync(path.join(projectRoot, 'patients_database.csv'), patientDbCsv, 'utf-8');
  } catch (error) {
    console.error('Failed to auto-export CSVs from database:', error);
  }
}

// Unified Database CRUD endpoints
export const db = {
  // Users
  getUsers: async () => {
    if (isSupabaseConfigured()) {
      const { data: pData } = await supabase.from('patients').select('*');
      const { data: dData } = await supabase.from('doctors').select('*');
      
      const patients = (pData || []).map(mapPatientRow);
      const doctors = (dData || []).map(mapDoctorRow);
      return [...patients, ...doctors] as User[];
    } else {
      return readLocalDb().users;
    }
  },
  getUserById: async (id: string) => {
    if (isSupabaseConfigured()) {
      const { data: pData } = await supabase.from('patients').select('*').eq('patient_id', id);
      if (pData && pData.length > 0) {
        return mapPatientRow(pData[0]);
      }

      const { data: dData } = await supabase.from('doctors').select('*').eq('doctor_id', id);
      if (dData && dData.length > 0) {
        return mapDoctorRow(dData[0]);
      }

      return undefined;
    } else {
      return readLocalDb().users.find(u => u.id === id);
    }
  },
  getUserByEmail: async (email: string) => {
    if (isSupabaseConfigured()) {
      // Check patients
      const { data: pData } = await supabase.from('patients').select('*').eq('email', email);
      if (pData && pData.length > 0) {
        return mapPatientRow(pData[0]);
      }

      // Check doctors by email OR doctor_id (Doctor ID login)
      const { data: dData } = await supabase
        .from('doctors')
        .select('*')
        .or(`doctor_id.eq.${email},email.eq.${email}`);
      
      if (dData && dData.length > 0) {
        return mapDoctorRow(dData[0]);
      }

      return undefined;
    } else {
      return readLocalDb().users.find(u => u.email.toLowerCase() === email.toLowerCase());
    }
  },
  createUser: async (user: User) => {
    if (isSupabaseConfigured()) {
      if (user.role === 'patient') {
        const row = mapPatientToRow({
          ...user,
          qrCodeId: user.id
        });
        const { error } = await supabase.from('patients').insert(row);
        if (error) throw error;
      } else {
        const row = mapDoctorToRow(user);
        const { error } = await supabase.from('doctors').insert(row);
        if (error) throw error;
      }
      triggerCsvExports().catch(err => console.error('Failed to trigger CSV exports:', err));
      return user;
    } else {
      const data = readLocalDb();
      data.users.push(user);
      writeLocalDb(data);
      triggerCsvExports().catch(err => console.error('Failed to trigger CSV exports:', err));
      return user;
    }
  },

  // Vaults
  getVaults: async () => {
    if (isSupabaseConfigured()) {
      const { data } = await supabase.from('patients').select('*');
      return (data || []).map(mapPatientRow) as MedicalVault[];
    } else {
      return readLocalDb().vaults;
    }
  },
  getVaultByPatientId: async (patientId: string) => {
    if (isSupabaseConfigured()) {
      const { data } = await supabase.from('patients').select('*').eq('patient_id', patientId);
      if (data && data.length > 0) {
        return mapPatientRow(data[0]);
      }
      // Return empty default vault
      return {
        patientId,
        bloodType: 'Unknown',
        height: '—',
        weight: '—',
        gender: 'Unknown',
        organDonor: false,
        noKnownAllergies: false,
        noKnownConditions: false,
        noKnownMedications: false,
        allergies: [],
        conditions: [],
        medications: [],
        emergencyContacts: [],
        documents: [],
        emergencyModeActive: true,
        address: ''
      };
    } else {
      const data = readLocalDb();
      let vault = data.vaults.find(v => v.patientId === patientId);
      if (!vault) {
        vault = {
          patientId,
          bloodType: 'Unknown',
          height: '—',
          weight: '—',
          gender: 'Unknown',
          organDonor: false,
          noKnownAllergies: false,
          noKnownConditions: false,
          noKnownMedications: false,
          allergies: [],
          conditions: [],
          medications: [],
          emergencyContacts: [],
          documents: [],
          emergencyModeActive: true,
          address: ''
        };
        data.vaults.push(vault);
        writeLocalDb(data);
        triggerCsvExports().catch(err => console.error('Failed to trigger CSV exports:', err));
      }
      return vault;
    }
  },
  updateVault: async (patientId: string, updatedVault: Partial<MedicalVault>) => {
    if (isSupabaseConfigured()) {
      const currentVault = await db.getVaultByPatientId(patientId);
      const newVault = { ...currentVault, ...updatedVault };
      
      // Sync file uploads to Supabase Storage before updating the record
      if (newVault.documents && newVault.documents.length > 0) {
        for (const doc of newVault.documents) {
          await uploadDocumentToStorage(patientId, doc);
        }
      }

      const row = mapPatientToRow(newVault);
      const { error } = await supabase.from('patients').update(row).eq('patient_id', patientId);
      if (error) throw error;
      
      triggerCsvExports().catch(err => console.error('Failed to trigger CSV exports:', err));
      return db.getVaultByPatientId(patientId);
    } else {
      const data = readLocalDb();
      const index = data.vaults.findIndex(v => v.patientId === patientId);
      if (index > -1) {
        data.vaults[index] = { ...data.vaults[index], ...updatedVault };
      } else {
        const vault: MedicalVault = {
          patientId,
          bloodType: updatedVault.bloodType || 'Unknown',
          height: updatedVault.height || '—',
          weight: updatedVault.weight || '—',
          gender: updatedVault.gender || 'Unknown',
          organDonor: updatedVault.organDonor || false,
          allergies: updatedVault.allergies || [],
          conditions: updatedVault.conditions || [],
          medications: updatedVault.medications || [],
          emergencyContacts: updatedVault.emergencyContacts || [],
          documents: updatedVault.documents || [],
          emergencyModeActive: updatedVault.emergencyModeActive !== undefined ? updatedVault.emergencyModeActive : true,
          address: updatedVault.address || ''
        };
        data.vaults.push(vault);
      }
      writeLocalDb(data);
      triggerCsvExports().catch(err => console.error('Failed to trigger CSV exports:', err));
      return db.getVaultByPatientId(patientId);
    }
  },

  // Audits (Optional audits table in Supabase — falls back to local JSON dynamically if relation doesn't exist)
  getAudits: async () => {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.from('audits').select('*');
        if (error) throw error;
        return (data || []).map(row => ({
          ...row,
          timestamp: new Date(row.timestamp).toISOString()
        })) as AuditLog[];
      } catch (err) {
        return readLocalDb().audits;
      }
    } else {
      return readLocalDb().audits;
    }
  },
  getAuditsByPatientId: async (patientId: string) => {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('audits')
          .select('*')
          .eq('patientId', patientId)
          .order('timestamp', { ascending: false });
        if (error) throw error;
        return (data || []).map(row => ({
          ...row,
          timestamp: new Date(row.timestamp).toISOString()
        })) as AuditLog[];
      } catch (err) {
        return readLocalDb().audits
          .filter(a => a.patientId === patientId)
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      }
    } else {
      return readLocalDb().audits
        .filter(a => a.patientId === patientId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }
  },
  createAudit: async (audit: Omit<AuditLog, 'id' | 'timestamp'>) => {
    const newAudit: AuditLog = {
      ...audit,
      id: Math.random().toString(36).substring(2, 11),
      timestamp: new Date().toISOString()
    };

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('audits').insert(newAudit);
        if (error) throw error;
      } catch (err) {
        // Fallback to local
        const data = readLocalDb();
        data.audits.push(newAudit);
        writeLocalDb(data);
      }
      return newAudit;
    } else {
      const data = readLocalDb();
      data.audits.push(newAudit);
      writeLocalDb(data);
      return newAudit;
    }
  },
  deleteAudit: async (auditId: string, patientId: string) => {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase
          .from('audits')
          .delete()
          .eq('id', auditId)
          .eq('patientId', patientId);
        if (error) throw error;
      } catch (err) {
        const data = readLocalDb();
        data.audits = data.audits.filter(a => !(a.id === auditId && a.patientId === patientId));
        writeLocalDb(data);
      }
    } else {
      const data = readLocalDb();
      data.audits = data.audits.filter(a => !(a.id === auditId && a.patientId === patientId));
      writeLocalDb(data);
    }
  },
  deleteAllAuditsByPatientId: async (patientId: string) => {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('audits').delete().eq('patientId', patientId);
        if (error) throw error;
      } catch (err) {
        const data = readLocalDb();
        data.audits = data.audits.filter(a => a.patientId !== patientId);
        writeLocalDb(data);
      }
    } else {
      const data = readLocalDb();
      data.audits = data.audits.filter(a => a.patientId !== patientId);
      writeLocalDb(data);
    }
  }
};
