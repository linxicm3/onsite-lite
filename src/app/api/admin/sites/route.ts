import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const sites = await prisma.site.findMany({
      include: {
        _count: {
          select: { checkins: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(sites);
  } catch (error) {
    console.error('Get admin sites error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, address, managerName, managerPhone } = await request.json();

    if (!name || !address || !managerName || !managerPhone) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    const site = await prisma.site.create({
      data: {
        name,
        address,
        managerName,
        managerPhone,
      },
    });

    return NextResponse.json(site);
  } catch (error) {
    console.error('Create site error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}