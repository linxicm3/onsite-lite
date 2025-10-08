import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { nowAEDT, toAEDT } from '@/lib/timezone';

export async function POST(request: NextRequest) {
  try {
    const { contractorId, siteId, assessmentAnswers, expectedCheckoutTime, reason } = await request.json();

    if (!contractorId || !siteId || !expectedCheckoutTime) {
      return NextResponse.json(
        { error: 'Contractor ID, Site ID, and expected checkout time required' },
        { status: 400 }
      );
    }

    if (!reason || !reason.trim()) {
      return NextResponse.json(
        { error: 'Reason for visit is required' },
        { status: 400 }
      );
    }

    // Check if contractor is already checked in to any site today (AEDT)
    const today = nowAEDT();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingCheckin = await prisma.checkin.findFirst({
      where: {
        contractorId,
        status: 'checked_in',
        checkinTime: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    if (existingCheckin) {
      return NextResponse.json(
        { error: 'Already checked in today' },
        { status: 400 }
      );
    }

    // Validate expected checkout time
    const expectedCheckout = toAEDT(new Date(expectedCheckoutTime));
    const now = nowAEDT();
    
    if (expectedCheckout <= now) {
      return NextResponse.json(
        { error: 'Expected checkout time must be in the future' },
        { status: 400 }
      );
    }

    if (expectedCheckout.toDateString() !== now.toDateString()) {
      return NextResponse.json(
        { error: 'Expected checkout must be on the same day' },
        { status: 400 }
      );
    }

    // Create new checkin
    const checkin = await prisma.checkin.create({
      data: {
        contractorId,
        siteId,
        status: 'checked_in',
        expectedCheckoutTime: expectedCheckout,
        reason: reason.trim(),
      },
      include: {
        site: true,
        contractor: true,
      },
    });

    return NextResponse.json({ checkinId: checkin.id, checkin });
  } catch (error) {
    console.error('Checkin error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}