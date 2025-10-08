import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    // Use environment variables for admin credentials
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    
    if (username === adminUsername && password === adminPassword) {
      // Create admin record if it doesn't exist
      let admin = await prisma.admin.findUnique({
        where: { username: 'admin' },
      });

      if (!admin) {
        admin = await prisma.admin.create({
          data: {
            username: adminUsername,
            password: adminPassword, // In production, hash this
            name: 'Administrator',
          },
        });
      }

      // In production, use proper JWT with the JWT_SECRET
      const token = process.env.JWT_SECRET ? 'admin-token-' + Date.now() : 'admin-token';
      
      return NextResponse.json({ 
        token,
        admin: { id: admin.id, name: admin.name, username: admin.username }
      });
    }

    return NextResponse.json(
      { error: 'Invalid credentials' },
      { status: 401 }
    );
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}