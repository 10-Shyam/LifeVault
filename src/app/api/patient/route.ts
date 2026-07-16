import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cookies } from 'next/headers';

export async function GET() {
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get('lifevault_session');

  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const userSession = JSON.parse(sessionCookie.value);
    if (userSession.role !== 'patient') {
      return NextResponse.json({ error: 'Access denied. Patient role required.' }, { status: 403 });
    }

    const vault = await db.getVaultByPatientId(userSession.id);
    return NextResponse.json({ success: true, vault });
  } catch (e) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function POST(request: Request) {
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get('lifevault_session');

  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const userSession = JSON.parse(sessionCookie.value);
    if (userSession.role !== 'patient') {
      return NextResponse.json({ error: 'Access denied. Patient role required.' }, { status: 403 });
    }

    const body = await request.json();
    const { bloodType, height, weight, gender, organDonor, noKnownAllergies, noKnownConditions, noKnownMedications, allergies, conditions, medications, emergencyContacts, documents, emergencyModeActive, address } = body;

    console.log('API POST - Received emergencyContacts:', emergencyContacts);

    const currentVault = await db.getVaultByPatientId(userSession.id);

    // Save update audit log for patients
    await db.createAudit({
      patientId: userSession.id,
      doctorName: userSession.name,
      doctorLicense: 'Self-Service',
      action: 'Profile Updated',
      details: 'Patient updated their own medical vault details.'
    });

    const updatedVault = await db.updateVault(userSession.id, {
      bloodType: bloodType !== undefined ? bloodType : currentVault.bloodType,
      height: height !== undefined ? height : currentVault.height,
      weight: weight !== undefined ? weight : currentVault.weight,
      gender: gender !== undefined ? gender : currentVault.gender,
      organDonor: organDonor !== undefined ? organDonor : currentVault.organDonor,
      noKnownAllergies: noKnownAllergies !== undefined ? noKnownAllergies : currentVault.noKnownAllergies,
      noKnownConditions: noKnownConditions !== undefined ? noKnownConditions : currentVault.noKnownConditions,
      noKnownMedications: noKnownMedications !== undefined ? noKnownMedications : currentVault.noKnownMedications,
      allergies: allergies !== undefined ? allergies : currentVault.allergies,
      conditions: conditions !== undefined ? conditions : currentVault.conditions,
      medications: medications !== undefined ? medications : currentVault.medications,
      emergencyContacts: emergencyContacts !== undefined ? emergencyContacts : currentVault.emergencyContacts,
      documents: documents !== undefined ? documents : currentVault.documents,
      emergencyModeActive: emergencyModeActive !== undefined ? emergencyModeActive : currentVault.emergencyModeActive,
      address: address !== undefined ? address : currentVault.address
    });

    console.log('API POST - Saved updatedVault emergencyContacts:', updatedVault.emergencyContacts);

    return NextResponse.json({ success: true, vault: updatedVault });
  } catch (error: any) {
    console.error('API POST - Error saving vault:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
