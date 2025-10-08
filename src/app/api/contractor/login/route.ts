import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { phone, name } = await request.json();

    if (!phone || phone.length !== 10) {
      return NextResponse.json(
        { error: 'Valid 10-digit phone number required' },
        { status: 400 }
      );
    }

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      );
    }

    // Find or create contractor
    let contractor = await prisma.contractor.findUnique({
      where: { phone },
    });

    if (!contractor) {
      contractor = await prisma.contractor.create({
        data: { 
          phone,
          name: name.trim()
        },
      });
    } else if (contractor.name !== name.trim()) {
      // Update name if it's different
      contractor = await prisma.contractor.update({
        where: { id: contractor.id },
        data: { name: name.trim() },
      });
    }

    return NextResponse.json({ contractorId: contractor.id });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}