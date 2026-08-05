import Link from "next/link";
import Image from "next/image";
import { formatVND } from "@/lib/format-currency";

interface OrderSummaryProps {
  cart: any;
  shippingFee: number;
  couponCode: string;
  setCouponCode: (code: string) => void;
  appliedCoupon: any;
  couponDiscount: number;
  isValidatingCoupon: boolean;
  couponError: string;
  handleApplyCoupon: () => void;
  handleRemoveCoupon: () => void;
}

export default function OrderSummary({
  cart,
  shippingFee,
  couponCode,
  setCouponCode,
  appliedCoupon,
  couponDiscount,
  isValidatingCoupon,
  couponError,
  handleApplyCoupon,
  handleRemoveCoupon,
}: OrderSummaryProps) {
  return (
    <div className="w-full">
      <div className="space-y-4 mb-6">
        {cart.items.map((item: any) => (
          <div key={item.id} className="flex gap-4 items-center">
            {item.product?.images?.[0] && (
              <div className="relative flex-shrink-0">
                <div className="relative h-16 w-16 overflow-hidden rounded-md border border-gray-200 bg-white">
                  <Image
                    src={item.product.images[0].url}
                    alt={item.product.images[0].altText || item.product.title}
                    fill
                    className="object-cover"
                  />
                </div>
                <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-gray-500/90 text-[11px] font-medium text-white shadow-sm z-10">
                  {item.quantity}
                </span>
              </div>
            )}
            <div className="flex flex-1 flex-col min-w-0">
              <h3 className="font-medium text-sm text-gray-900 truncate">
                {item.product?.title}
              </h3>
              {item.variant && (
                <p className="text-xs text-gray-500 mt-0.5">{item.variant.title}</p>
              )}
            </div>
            <div className="text-right flex-shrink-0">
              <p className="font-medium text-sm text-gray-900">
                {formatVND((item.price || 0) * item.quantity)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Coupon Code Input */}
      <div className="pt-6 border-t border-gray-200">
        {appliedCoupon ? (
          <div className="flex items-center justify-between p-3 bg-gray-100/50 border border-gray-200 rounded-md">
            <div className="flex items-center gap-2">
              <span className="text-gray-500">🏷️</span>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {appliedCoupon.code}
                </p>
                <p className="text-xs text-gray-500">
                  {appliedCoupon.description || `Giảm ${formatVND(couponDiscount)}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="text-sm text-gray-500 hover:text-red-600 font-medium px-2 py-1"
            >
              Xóa
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="Mã giảm giá"
              className="flex-1 rounded-md border border-gray-300 px-3 py-3 text-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black transition-colors"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              disabled={isValidatingCoupon || !couponCode.trim()}
              className="px-6 py-3 bg-gray-200 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isValidatingCoupon ? "..." : "Sử dụng"}
            </button>
          </div>
        )}
        {couponError && !appliedCoupon && (
          <p className="mt-2 text-xs text-red-600">{couponError}</p>
        )}
      </div>

      {/* Order Summary */}
      <div className="mt-6 space-y-3 border-t border-gray-200 pt-6">
        <div className="flex justify-between text-sm text-gray-600">
          <span>Tạm tính</span>
          <span className="font-medium text-gray-900">{formatVND(cart.totalPrice || 0)}</span>
        </div>
        <div className="flex justify-between text-sm text-gray-600">
          <span>Phí vận chuyển</span>
          <span className="font-medium text-gray-900">
            {shippingFee > 0 ? formatVND(shippingFee) : "---"}
          </span>
        </div>
        {couponDiscount > 0 && (
          <div className="flex justify-between text-sm text-gray-600">
            <span>Giảm giá ({appliedCoupon?.code})</span>
            <span className="font-medium text-gray-900">-{formatVND(couponDiscount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-gray-200 pt-4 items-center">
          <span className="text-base text-gray-900">Tổng cộng</span>
          <div className="flex items-end gap-2">
            <span className="text-xs text-gray-500 mb-1">VND</span>
            <span className="text-2xl font-medium text-gray-900">
              {formatVND((cart.totalPrice || 0) + shippingFee - couponDiscount)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
