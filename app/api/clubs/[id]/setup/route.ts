import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

interface SetupPayload {
  courts: Array<{
    id: string;
    name: string;
    surfaceType: string;
  }>;
  preferences: {
    autoApproveBookings: boolean;
    enableWaitlist: boolean;
    notifyOnBooking: boolean;
    defaultCancellationWindow: string;
  };
}

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { id: clubId } = await props.params;

  try {
    const payload: SetupPayload = await request.json();

    // Update club with courts and preferences
    const updatedClub = await prisma.club.update({
      where: { id: clubId },
      data: {
        totalCourts: payload.courts.length,
        // Store preferences as JSON (you may want to extend the Club model for these)
      },
    });

    return NextResponse.json(
      {
        success: true,
        club: updatedClub,
        message: 'Setup complete',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Setup error:', error);
    return NextResponse.json(
      { message: 'Failed to complete setup' },
      { status: 500 }
    );
  }
}
