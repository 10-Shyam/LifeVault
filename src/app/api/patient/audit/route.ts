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

    const audits = await db.getAuditsByPatientId(userSession.id);
    return NextResponse.json({ success: true, audits });
  } catch (e) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function DELETE(req: Request) {
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get('lifevault_session');

  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const userSession = JSON.parse(sessionCookie.value);
    if (userSession.role !== 'patient') {
      return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));

    if (body.auditId) {
      // Delete single entry
      await db.deleteAudit(body.auditId, userSession.id);
    } else {
      // Delete all entries for this patient
      await db.deleteAllAuditsByPatientId(userSession.id);
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to delete audit.' }, { status: 500 });
  }
}

