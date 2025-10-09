import { NextRequest, NextResponse } from 'next/server';
import { mcpClient } from '@/lib/mcp-client';

export async function POST(request: NextRequest) {
  try {
    const { phone, name, siteId, expectedCheckoutTime, reason } = await request.json();
    
    if (!phone || !name || !siteId || !expectedCheckoutTime || !reason) {
      return NextResponse.json(
        { error: 'All fields are required: phone, name, siteId, expectedCheckoutTime, reason' },
        { status: 400 }
      );
    }

    const result = await mcpClient.contractorCheckin({
      phone,
      name,
      siteId,
      expectedCheckoutTime,
      reason
    });
    
    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error checking in contractor:', error);
    return NextResponse.json(
      { error: 'Failed to check in contractor' },
      { status: 500 }
    );
  }
}