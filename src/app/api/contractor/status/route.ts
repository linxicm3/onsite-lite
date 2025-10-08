import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { nowAEDT } from '@/lib/timezone';

export async function POST(request: NextRequest) {
  try {
    const { contractorId } = await request.json();

    if (!contractorId) {
      return NextResponse.json(
        { error: 'Contractor ID required' },
        { status: 400 }
      );
    }

    // Check if contractor has an active check-in today (AEDT)
    const today = nowAEDT();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const activeCheckin = await prisma.checkin.findFirst({
      where: {
        contractorId,
        status: 'checked_in',
        checkinTime: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        site: true,
        contractor: true,
      },
    });

    return NextResponse.json({ 
      hasActiveCheckin: !!activeCheckin,
      activeCheckin: activeCheckin || null
    });
  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}