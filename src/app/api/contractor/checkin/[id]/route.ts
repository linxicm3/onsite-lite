import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const checkin = await prisma.checkin.findUnique({
      where: { id },
      include: {
        site: true,
        contractor: true,
      },
    });

    if (!checkin) {
      return NextResponse.json(
        { error: 'Checkin not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(checkin);
  } catch (error) {
    console.error('Get checkin error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}