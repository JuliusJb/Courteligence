import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

declare global {
  var verificationCodes: Map<string, { code: string; expiresAt: number }>;
}

if (!global.verificationCodes) {
  global.verificationCodes = new Map();
}

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { id: clubId } = await props.params;

  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { message: 'Email is required' },
        { status: 400 }
      );
    }

    // Verify club exists
    const club = await prisma.club.findUnique({ where: { id: clubId } });
    if (!club) {
      return NextResponse.json(
        { message: 'Club not found' },
        { status: 404 }
      );
    }

    // Generate 6-digit code
    const code = crypto.randomInt(100000, 999999).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    // Store code
    global.verificationCodes.set(`${clubId}:${email}`, { code, expiresAt });

    // TODO: Send email with code
    // For now, log it for development
    console.log(`[DEV] Verification code for ${email}: ${code}`);

    return NextResponse.json(
      {
        success: true,
        message: 'Verification code sent',
        // Remove this in production - only for testing
        _devCode: process.env.NODE_ENV === 'development' ? code : undefined,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Send verification code error:', error);
    return NextResponse.json(
      { message: 'Failed to send verification code' },
      { status: 500 }
    );
  }
}
