import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  const tunnelFilePath = path.join(process.cwd(), 'src', 'lib', 'tunnel.json');
  try {
    if (fs.existsSync(tunnelFilePath)) {
      const data = fs.readFileSync(tunnelFilePath, 'utf-8');
      const parsed = JSON.parse(data);
      return NextResponse.json(
        { success: true, url: parsed.url || '' },
        {
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0',
          }
        }
      );
    }
  } catch (e) {
    console.error('Failed to read tunnel URL:', e);
  }
  return NextResponse.json(
    { success: true, url: '' },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      }
    }
  );
}
