import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { nowAEDT } from '@/lib/timezone';

export async function GET() {
  try {
    const today = nowAEDT();
    today.setHours(0, 0, 0, 0);

    const checkins = await prisma.checkin.findMany({
      where: {
        checkinTime: {
          gte: today,
        },
      },
      include: {
        contractor: {
          select: {
            phone: true,
            name: true,
          },
        },
        site: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { checkinTime: 'desc' },
      take: 20,
    });

    return NextResponse.json(checkins);
  } catch (error) {
    console.error('Get recent checkins error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}