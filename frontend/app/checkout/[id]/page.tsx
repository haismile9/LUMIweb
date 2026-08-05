import { notFound } from 'next/navigation';
import backendAPI from '@/lib/api/backend-api';
import Link from 'next/link';
import CheckoutForm from '@/components/checkout/checkout-form';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookieStore = await cookies();

  let cart;
  try {
    const response = await backendAPI.getCart(id, {
      headers: {
        Cookie: cookieStore.toString(),
      },
    });
    cart = response.data;
  } catch (error) {
    console.error('Error fetching cart:', error);
    notFound();
  }

  if (cart?.status === 'CONVERTED') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-6">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Giỏ hàng đã được xử lý</h1>
          <p className="mt-4 text-gray-600">
            Đơn hàng của bạn đã được tạo thành công. Vui lòng kiểm tra email để xem chi tiết hoặc tiếp tục thanh toán đơn hàng.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-block rounded-md bg-black px-6 py-3 text-white hover:bg-gray-800"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  if (!cart || !cart.items || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">Giỏ hàng trống</h1>
          <p className="mt-4 text-gray-600">Thêm sản phẩm vào giỏ hàng để thanh toán.</p>
          <Link
            href="/shop"
            className="mt-8 inline-block rounded-md bg-black px-6 py-3 text-white hover:bg-gray-800"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight mb-8">Thanh toán</h1>
      <CheckoutForm cart={cart} />
    </div>
  );
}
