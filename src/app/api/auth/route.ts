import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cookies } from 'next/headers';

export async function GET() {
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get('lifevault_session');

  if (!sessionCookie) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  try {
    const userSession = JSON.parse(sessionCookie.value);
    const user = await db.getUserById(userSession.id);
    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    const { password, ...userWithoutPassword } = user;
    return NextResponse.json({ authenticated: true, user: userWithoutPassword });
  } catch (e) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, name, email, password, role, doctorLicense } = body;

    const cookieStore = cookies();

    if (action === 'logout') {
      // Clear cookie
      cookieStore.set('lifevault_session', '', { maxAge: 0, path: '/' });
      return NextResponse.json({ success: true });
    }

    if (action === 'signup') {
      if (!name || !email || !password || !role) {
        return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
      }

      if (role === 'doctor' && doctorLicense) {
        const existingLicense = await db.getUserByEmail(doctorLicense);
        if (existingLicense) {
          return NextResponse.json({ error: 'Doctor ID already registered' }, { status: 400 });
        }
      }

      const existingUser = await db.getUserByEmail(email);
      if (existingUser) {
        return NextResponse.json({ error: 'Email or User already registered' }, { status: 400 });
      }

      // Simple password hashing representation for local demo
      const user = await db.createUser({
        id: 'usr_' + Math.random().toString(36).substring(2, 11),
        name,
        email,
        password, // stored plain for local sandbox database
        role,
        doctorLicense: role === 'doctor' ? doctorLicense || 'NPI-100000' : undefined
      });

      // Save session
      const { password: _, ...sessionUser } = user;
      cookieStore.set('lifevault_session', JSON.stringify(sessionUser), {
        path: '/',
        maxAge: 60 * 60 * 24 * 7 // 7 days
      });

      return NextResponse.json({ success: true, user: sessionUser });
    }

    if (action === 'login') {
      if (!email || !password) {
        return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
      }

      const user = await db.getUserByEmail(email);
      if (!user || user.password !== password) {
        return NextResponse.json({ error: role === 'doctor' ? 'Invalid Doctor ID or password' : 'Invalid email or password' }, { status: 401 });
      }

      if (user.role !== role) {
        return NextResponse.json({ error: `Not registered as a ${role}` }, { status: 401 });
      }

      // Save session
      const { password: _, ...sessionUser } = user;
      cookieStore.set('lifevault_session', JSON.stringify(sessionUser), {
        path: '/',
        maxAge: 60 * 60 * 24 * 7 // 7 days
      });

      return NextResponse.json({ success: true, user: sessionUser });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
