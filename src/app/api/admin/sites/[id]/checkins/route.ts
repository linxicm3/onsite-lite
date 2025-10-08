import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { nowAEDT } from '@/lib/timezone';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Get today's date range (AEDT)
    const today = nowAEDT();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const checkins = await prisma.checkin.findMany({
      where: {
        siteId: id,
        checkinTime: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        contractor: {
          select: {
            phone: true,
            name: true,
          },
        },
      },
      orderBy: { checkinTime: 'desc' },
    });

    return NextResponse.json(checkins);
  } catch (error) {
    console.error('Get site checkins error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}