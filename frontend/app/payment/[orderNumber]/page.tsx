'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import backendAPI from '@/lib/api/backend-api';
import Image from 'next/image';
import Link from 'next/link';
import { toast } from 'sonner';
import { useCartStore } from '@/store/cart-store';

const formatVnd = (value: string | number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(Number(value) || 0);

export default function PaymentPage({ 
  params 
}: { 
  params: Promise<{ orderNumber: string }> 
}) {
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(600); // 10 minutes default
  const [isExpired, setIsExpired] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  useEffect(() => {
    async function loadOrder() {
      try {
        const { orderNumber } = await params;
        const email = sessionStorage.getItem('orderEmail');
        
        if (!email) {
          setError('Đã hết phiên xem đơn hàng. Vui lòng thử lại.');
          setLoading(false);
          return;
        }

        const response = await backendAPI.getOrderByNumber(orderNumber, email);
        const orderData = response ? (response.data || response) : null;
        
        if (!orderData) {
          setError('Không tìm thấy đơn hàng.');
          setLoading(false);
          return;
        }

        // Redirect if not Sepay or already paid
        if (orderData.paymentMethod !== 'sepay' || orderData.paymentStatus === 'PAID') {
          router.replace(`/order-success/${orderData.orderNumber}`);
          return;
        }

        setOrder(orderData);

        // Calculate time left based on order creation time (10 minutes = 600000 ms)
        if (orderData.createdAt) {
          const createdAtTime = new Date(orderData.createdAt).getTime();
          const expireTime = createdAtTime + 10 * 60 * 1000;
          const now = new Date().getTime();
          const remainingSeconds = Math.floor((expireTime - now) / 1000);
          
          if (remainingSeconds <= 0) {
            setIsExpired(true);
            setTimeLeft(0);
          } else {
            setTimeLeft(remainingSeconds);
          }
        }
      } catch (err: any) {
        console.error('Error fetching order:', err);
        setError('Không thể tải thông tin đơn hàng.');
      } finally {
        setLoading(false);
      }
    }
    loadOrder();
  }, [params, router]);

  // Countdown Timer
  useEffect(() => {
    if (!order || isExpired || timeLeft <= 0) return;

    const timerId = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerId);
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [order, isExpired, timeLeft]);

  // Polling for SePay payment status
  useEffect(() => {
    if (!order || order.paymentMethod !== 'sepay' || order.paymentStatus === 'PAID' || isExpired) {
      return;
    }

    const intervalId = setInterval(async () => {
      try {
        const email = sessionStorage.getItem('orderEmail');
        if (!email) return;
        const response = await backendAPI.getOrderByNumber(order.orderNumber, email);
        const orderData = response ? (response.data || response) : null;
        if (orderData && orderData.paymentStatus === 'PAID') {
          setOrder(orderData);
          clearInterval(intervalId);
          router.replace(`/order-success/${orderData.orderNumber}`);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 3000);

    return () => clearInterval(intervalId);
  }, [order, router, isExpired]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleCancelTransaction = () => {
    setShowCancelModal(true);
  };

  const confirmCancel = async () => {
    setShowCancelModal(false);
    
    // 1. Cancel the order on the backend to restore inventory
    if (order && order.id) {
      try {
        const email = sessionStorage.getItem('orderEmail');
        await backendAPI.cancelOrder(order.id, 'Khách hàng hủy trên trang thanh toán', email || undefined);
      } catch (error) {
        console.warn('Failed to cancel order on backend:', error);
      }
    }

    // 2. Restore items to cart
    if (order && order.items) {
      const itemsToRestore = order.items.map((item: any) => ({
        productId: item.productId,
        variantId: item.variantId || item.productId,
        quantity: Number(item.quantity),
      }));
      
      try {
        const { restoreItems } = await import('@/components/cart/actions');
        await restoreItems(itemsToRestore);
      } catch (err) {
        console.error('Failed to restore items to backend cart', err);
      }
      
      // Update local store for immediate UI response
      const { addToCart } = useCartStore.getState();
      order.items.forEach((item: any) => {
        addToCart({
          id: Math.random().toString(36).substring(7),
          productId: item.productId,
          variantId: item.variantId,
          title: item.title || item.product?.title || 'Sản phẩm',
          variantTitle: item.variantTitle !== 'Default Title' ? item.variantTitle : undefined,
          price: Number(item.price),
          quantity: Number(item.quantity),
          imageUrl: item.imageUrl || item.product?.images?.[0]?.url,
          handle: item.product?.handle || item.productId,
        });
      });
    }

    toast.success('Đã hủy giao dịch và khôi phục giỏ hàng');
    router.replace('/'); 
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-32 text-center h-screen flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600">Đang khởi tạo cổng thanh toán...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-32 text-center h-screen flex flex-col items-center justify-center">
        <p className="text-red-600 mb-4">{error || 'Không tìm thấy đơn hàng'}</p>
        <Link href="/" className="inline-block bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition">
          Về trang chủ
        </Link>
      </div>
    );
  }

  const QR_URL = order.payments?.[0]?.qrCode || `https://img.vietqr.io/image/ACB-28833577-compact.jpg?amount=${order.total}&addInfo=${order.orderNumber}&accountName=LUMI`;

  return (
    <div className="min-h-screen bg-gray-50 py-12 flex flex-col items-center">
      <div className="max-w-4xl w-full bg-white shadow-xl rounded-xl overflow-hidden p-8 border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900 mb-8 text-center md:text-left">Thanh toán đơn hàng</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          
          {/* Left Column: Order Info & QR Code */}
          <div className="flex flex-col items-center md:items-start">
            <div className="w-full space-y-3 text-sm text-left mb-6">
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-600">Mã đơn hàng:</span>
                <span className="font-semibold text-gray-900">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-600">Số tiền:</span>
                <span className="font-bold text-red-600 text-base">{formatVnd(order.total)}</span>
              </div>
              <div className="flex justify-between items-center pb-2">
                <span className="text-gray-600">Hết hạn sau:</span>
                <span className={`font-bold text-lg ${timeLeft < 120 ? 'text-red-600 animate-pulse' : 'text-blue-600'}`}>
                  {formatTime(timeLeft)}
                </span>
              </div>
            </div>

            {isExpired ? (
              <div className="text-center p-6 bg-red-50 border border-red-200 rounded-lg w-full">
                <h3 className="text-lg font-bold text-red-700 mb-2">Đã hết thời gian thanh toán</h3>
                <p className="text-red-600 text-sm mb-4">Giao dịch này đã hết hạn do vượt quá thời gian cho phép (10 phút).</p>
                <button 
                  onClick={() => router.replace('/')}
                  className="px-6 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition w-full font-medium"
                >
                  Quay lại trang chủ
                </button>
              </div>
            ) : (
              <div className="w-full text-center flex flex-col items-center">
                <style>{`
                  @keyframes shine {
                    0% { transform: translateX(-150%) skewX(-25deg); }
                    80%, 100% { transform: translateX(250%) skewX(-25deg); }
                  }
                `}</style>
                
                <div className="relative bg-white p-3 rounded-xl shadow-sm border border-gray-200 mb-4 inline-block overflow-hidden">
                  <Image 
                    src={QR_URL} 
                    alt="VietQR Code" 
                    width={220} 
                    height={220}
                    className="mx-auto relative z-10"
                    unoptimized
                  />
                  
                  {/* Shine effect */}
                  <div 
                    className="absolute top-0 left-0 z-20 pointer-events-none bg-gradient-to-r from-transparent via-white/80 to-transparent w-1/2 h-full" 
                    style={{ animation: 'shine 2s ease-in-out infinite' }} 
                  />
                </div>



                <p className="text-[11px] text-gray-500 mb-6 max-w-xs px-4">
                  Nên quét bằng ứng dụng ngân hàng, quét bằng Momo hoặc VNPay, ... có thể sẽ lâu hơn
                </p>

                <button
                  onClick={handleCancelTransaction}
                  className="w-full max-w-[200px] text-center text-red-500 hover:text-red-700 hover:bg-red-50 border border-red-200 rounded-lg py-2 font-medium transition text-sm flex items-center justify-center mx-auto"
                >
                  <span className="mr-2">✕</span> Hủy Giao Dịch
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Support Info */}
          <div className="hidden md:flex flex-col justify-start">
            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100 h-full">
              <h3 className="font-bold text-gray-900 mb-6 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                Hỗ trợ & Chăm sóc khách hàng
              </h3>
              
              <ul className="space-y-4 text-sm text-gray-700">
                <li className="flex items-start">
                  <span className="font-medium w-24 text-gray-500">Email:</span>
                  <a href="mailto:lumieyewear.vn@gmail.com" className="hover:text-blue-600 font-medium text-gray-900">lumieyewear.vn@gmail.com</a>
                </li>
                <li className="flex items-start">
                  <span className="font-medium w-24 text-gray-500">Hotline:</span>
                  <a href="tel:0368795238" className="hover:text-blue-600 font-medium text-gray-900">0368.795.238</a>
                </li>
                <li className="flex items-start">
                  <span className="font-medium w-24 text-gray-500">Instagram:</span>
                  <a href="https://www.instagram.com/lumi.eyewear/" className="hover:text-blue-600 font-medium text-gray-900">@lumi.eyewear</a>
                </li>
              </ul>

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-xs text-gray-500 leading-relaxed text-justify">
                  Đội ngũ CSKH của Lumi Eyewear sẽ phản hồi bạn trong thời gian làm việc sớm nhất. Đừng ngần ngại liên hệ nếu bạn cần sự trợ giúp về đơn hàng hoặc thanh toán.
                </p>
              </div>
            </div>
          </div>
          
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-8 max-w-[360px] w-full mx-4 shadow-2xl flex flex-col items-center text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full border-[3px] border-orange-200 flex items-center justify-center mb-6">
              <span className="text-orange-400 text-3xl font-bold">!</span>
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-8">
              Bạn có chắc sẽ hủy giao dịch?
            </h3>
            <div className="flex gap-4 w-full justify-center">
              <button
                onClick={confirmCancel}
                className="bg-[#bfe1ff] text-white border-2 border-[#a8d4ff] font-bold py-2.5 px-8 rounded-lg hover:bg-[#a8d4ff] transition w-[110px]"
              >
                Có
              </button>
              <button
                onClick={() => setShowCancelModal(false)}
                className="bg-[#6b7280] text-white font-bold py-2.5 px-8 rounded-lg hover:bg-gray-600 transition w-[110px]"
              >
                Không
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
