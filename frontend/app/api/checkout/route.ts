import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_BASE_URL } from '@/lib/api/config';

const BACKEND_URL = API_BASE_URL;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Forward the request to backend
    const cookieHeader = request.headers.get('cookie') || '';
    const authHeader = request.headers.get('authorization') || '';
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (cookieHeader) headers['Cookie'] = cookieHeader;
    if (authHeader) headers['Authorization'] = authHeader;

    const response = await fetch(`${BACKEND_URL}/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.error('Backend returned non-JSON:', text);
      return NextResponse.json({ message: 'Backend error' }, { status: response.status });
    }

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    // Extract cancelToken if present and set it as HttpOnly cookie
    if (data.cancelToken) {
      const orderId = data.order.id;
      // Set HttpOnly cookie scoped to the order
      const cookieStore = await cookies();
      cookieStore.set(`cancelToken_${orderId}`, data.cancelToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24, // 1 day
      });
      
      // Remove cancelToken from response to frontend
      delete data.cancelToken;
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Checkout Proxy Error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
