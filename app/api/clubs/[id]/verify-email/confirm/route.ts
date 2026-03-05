import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// Reference to the same map from send/route.ts
// In production, use Redis or database
declare global {
  var verificationCodes: Map<string, { code: string; expiresAt: number }>;
}

// Initialize if not exists
if (!global.verificationCodes) {
  global.verificationCodes = new Map();
}

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { id: clubId } = await props.params;

  try {
    const { email, code } = await request.json();

    if (!email || !code) {
      return NextResponse.json(
        { message: 'Email and code are required' },
        { status: 400 }
      );
    }

    const key = `${clubId}:${email}`;
    const stored = global.verificationCodes.get(key);

    if (!stored) {
      return NextResponse.json(
        { message: 'No verification code found. Please request a new one.' },
        { status: 400 }
      );
    }

    if (stored.expiresAt < Date.now()) {
      global.verificationCodes.delete(key);
      return NextResponse.json(
        { message: 'Verification code has expired' },
        { status: 400 }
      );
    }

    if (stored.code !== code) {
      return NextResponse.json(
        { message: 'Invalid verification code' },
        { status: 400 }
      );
    }

    // Code is valid - just ensure club still exists.
    // Club model does not persist email verification fields in this schema.
    const club = await prisma.club.findUnique({ where: { id: clubId } });
    if (!club) {
      return NextResponse.json(
        { message: 'Club not found' },
        { status: 404 }
      );
    }

    // Clear the code
    global.verificationCodes.delete(key);

    return NextResponse.json(
      {
        success: true,
        message: 'Email verified successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Verify email error:', error);
    return NextResponse.json(
      { message: 'Failed to verify email' },
      { status: 500 }
    );
  }
}
