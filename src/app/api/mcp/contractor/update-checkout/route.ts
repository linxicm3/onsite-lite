import { NextRequest, NextResponse } from 'next/server';
import { mcpClient } from '@/lib/mcp-client';

export async function POST(request: NextRequest) {
  try {
    const { phone, expectedCheckoutTime } = await request.json();
    
    if (!phone || !expectedCheckoutTime) {
      return NextResponse.json(
        { error: 'Phone number and expected checkout time are required' },
        { status: 400 }
      );
    }

    const result = await mcpClient.updateExpectedCheckout(phone, expectedCheckoutTime);
    
    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error updating expected checkout:', error);
    return NextResponse.json(
      { error: 'Failed to update expected checkout' },
      { status: 500 }
    );
  }
}