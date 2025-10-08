import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { toAEDT } from '@/lib/timezone';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { checkoutTime } = await request.json();

    if (!checkoutTime) {
      return NextResponse.json(
        { error: 'Checkout time required' },
        { status: 400 }
      );
    }

    const checkin = await prisma.checkin.findUnique({
      where: { id },
    });

    if (!checkin) {
      return NextResponse.json(
        { error: 'Checkin not found' },
        { status: 404 }
      );
    }

    if (checkin.status !== 'checked_in') {
      return NextResponse.json(
        { error: 'Already checked out' },
        { status: 400 }
      );
    }

    const updatedCheckin = await prisma.checkin.update({
      where: { id },
      data: {
        actualCheckoutTime: toAEDT(new Date(checkoutTime)),
        status: 'checked_out',
      },
      include: {
        site: true,
        contractor: true,
      },
    });

    return NextResponse.json(updatedCheckin);
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}