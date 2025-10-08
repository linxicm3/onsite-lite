import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const sites = await prisma.site.findMany({
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(sites);
  } catch (error) {
    console.error('Get sites error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}