import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_BASE_URL } from '@/lib/api/config';

const BACKEND_URL = API_BASE_URL;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, reason, email } = body;

    // Read the cancelToken from cookie
    const cookieStore = await cookies();
    const cancelTokenCookie = cookieStore.get(`cancelToken_${orderId}`);
    const cancelToken = cancelTokenCookie?.value;

    // Forward the request to backend
    const cookieHeader = request.headers.get('cookie') || '';
    const authHeader = request.headers.get('authorization') || '';
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (cookieHeader) headers['Cookie'] = cookieHeader;
    if (authHeader) headers['Authorization'] = authHeader;

    const response = await fetch(`${BACKEND_URL}/orders/${orderId}/cancel`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        reason,
        email,
        cancelToken, // Passing the secure token to backend
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Cancel Proxy Error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
