import { NextResponse } from 'next/server';
import { mcpClient } from '@/lib/mcp-client';

export async function GET() {
  try {
    const result = await mcpClient.getTimezoneInfo();
    
    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error fetching timezone info:', error);
    return NextResponse.json(
      { error: 'Failed to fetch timezone info' },
      { status: 500 }
    );
  }
}