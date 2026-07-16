import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const patientIdInput = searchParams.get('patientId');

    if (!patientIdInput) {
      return NextResponse.json({ error: 'Patient ID is required' }, { status: 400 });
    }

    // Robust patient lookup (matches usr_xyz, xyz, and substring-chopped IDs)
    let patientUser = await db.getUserById(patientIdInput);
    let realPatientId = patientIdInput;

    if (!patientUser) {
      const users = await db.getUsers();
      patientUser = users.find(u => 
        u.role === 'patient' && 
        (u.id === patientIdInput || 
         u.id.substring(4) === patientIdInput || 
         u.id.substring(4, 12) === patientIdInput ||
         u.id.toLowerCase().includes(patientIdInput.toLowerCase()))
      );
      if (patientUser) {
        realPatientId = patientUser.id;
      }
    }

    if (!patientUser) {
      return NextResponse.json({ error: 'Patient profile not found' }, { status: 404 });
    }

    const vault = await db.getVaultByPatientId(realPatientId);

    // GET requests always return a locked, masked payload to force authentication
    const basicPayload = {
      patientId: vault.patientId,
      name: patientUser.name,
      allergies: (vault.allergies || []).filter((a: any) => a.severity === 'Severe'),
      requiresVerification: true
    };

    return NextResponse.json({ success: true, profile: basicPayload });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { role, patientId, doctorName, doctorLicense, reason, email, password } = body;

    if (!patientId) {
      return NextResponse.json({ error: 'Patient ID is required' }, { status: 400 });
    }

    // Robust patient lookup to get user
    let patientUser = await db.getUserById(patientId);
    let realPatientId = patientId;

    if (!patientUser) {
      const users = await db.getUsers();
      patientUser = users.find(u => 
        u.role === 'patient' && 
        (u.id === patientId || 
         u.id.substring(4) === patientId || 
         u.id.substring(4, 12) === patientId ||
         u.id.toLowerCase().includes(patientId.toLowerCase()))
      );
      if (patientUser) {
        realPatientId = patientUser.id;
      }
    }

    if (!patientUser || patientUser.role !== 'patient') {
      return NextResponse.json({ error: 'Patient profile not found' }, { status: 404 });
    }

    const vault = await db.getVaultByPatientId(realPatientId);

    if (role === 'patient') {
      // 1. Verify credentials for patient self-unlock
      if (!email || !password) {
        return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
      }

      const user = await db.getUserByEmail(email);
      if (!user || user.password !== password) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
      }

      // Check if this user owns the record
      const isOwner = user.id === realPatientId;
      if (!isOwner) {
        return NextResponse.json({ error: 'Access denied. You can only view your own emergency profile.' }, { status: 403 });
      }

      // 2. Log patient self preview audit
      await db.createAudit({
        patientId: realPatientId,
        doctorName: 'Patient (Self)',
        doctorLicense: 'Self-Service',
        action: 'Emergency Record Previewed',
        details: 'Patient authenticated and viewed their own emergency QR code.'
      });

      return NextResponse.json({ 
        success: true, 
        name: patientUser.name,
        vault 
      });
    } else {
      // Doctor unlock flow
      if (!doctorName || !doctorLicense) {
        return NextResponse.json({ error: 'Doctor Name and License number are required' }, { status: 400 });
      }

      // Log the Level 2 access (security bypass)
      await db.createAudit({
        patientId: realPatientId,
        doctorName,
        doctorLicense,
        action: 'Emergency Level 2 Access Unlocked',
        details: `Full Medical Vault unlocked by Doctor: ${doctorName} (License: ${doctorLicense}). Purpose: ${reason || 'Emergency medical review'}`
      });

      return NextResponse.json({ 
        success: true, 
        name: patientUser.name,
        vault 
      });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
