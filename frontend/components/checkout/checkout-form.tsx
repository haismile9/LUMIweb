"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import backendAPI from "@/lib/api/backend-api";
import { useCartStore } from "@/store/cart-store";
import { toast } from "sonner";
import { ChevronRight, ShoppingCart, ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatVND } from "@/lib/format-currency";

// Hooks
import { useVnUnits } from "@/hooks/use-vn-units";
import { useCheckoutAddress } from "@/hooks/use-checkout-address";
import { useCheckoutShipping } from "@/hooks/use-checkout-shipping";
import { useCheckoutCoupon } from "@/hooks/use-checkout-coupon";

// Components
import AddressSection from "./AddressSection";
import EditAddressModal from "./EditAddressModal";
import ShippingMethodSection from "./ShippingMethodSection";
import PaymentMethodSection from "./PaymentMethodSection";
import OrderSummary from "./OrderSummary";

interface CartItem {
  id: string;
  quantity: number;
  price: number;
  product?: {
    id: string;
    title: string;
    images?: Array<{ url: string; altText?: string }>;
  };
  variant?: {
    id: string;
    title: string;
  };
}

interface Cart {
  id: string;
  items: CartItem[];
  totalPrice: number;
  discountAmount?: number;
}

interface CheckoutFormProps {
  cart: Cart;
}

export default function CheckoutForm({ cart }: CheckoutFormProps) {
  const router = useRouter();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isOrderSummaryOpen, setIsOrderSummaryOpen] = useState(false);

  const { vnUnits, getWards } = useVnUnits();
  
  const addressHook = useCheckoutAddress();
  
  const activeProvince = useMemo(() => {
    if (addressHook.useNewAddress || (!addressHook.selectedAddressId && (addressHook.addressesData?.data || []).length === 0)) {
      return addressHook.formData.city;
    } else if (addressHook.selectedAddressId) {
      const addr = (addressHook.addressesData?.data || []).find((a: any) => a.id === addressHook.selectedAddressId);
      if (addr) return addr.province || addr.city;
    }
    return "";
  }, [addressHook.formData.city, addressHook.selectedAddressId, addressHook.useNewAddress, addressHook.addressesData]);

  const shippingHook = useCheckoutShipping(activeProvince);
  const couponHook = useCheckoutCoupon(cart.totalPrice || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setValidationErrors({});

    // Form Validation for new address
    if (addressHook.useNewAddress || (!addressHook.selectedAddressId && !addressHook.user)) {
      const newErrors: Record<string, string> = {};
      if (!addressHook.formData.email) newErrors.email = "Địa chỉ email không được trống";
      if (!addressHook.formData.name) newErrors.name = "Họ và tên không được trống";
      if (!addressHook.formData.phone) newErrors.phone = "Số điện thoại không được trống";
      if (!addressHook.formData.address1) newErrors.address1 = "Địa chỉ không được trống";
      if (!addressHook.formData.city) newErrors.city = "Vui lòng chọn tỉnh / thành";
      if (!addressHook.formData.ward) newErrors.ward = "Vui lòng chọn quận huyện / phường xã";

      if (Object.keys(newErrors).length > 0) {
        setValidationErrors(newErrors);
        setIsSubmitting(false);
        return;
      }
    }

    try {
      if (!shippingHook.selectedShippingMethod) {
        setError("Vui lòng chọn phương thức vận chuyển");
        setIsSubmitting(false);
        return;
      }

      const orderData: Parameters<typeof backendAPI.createOrder>[0] = {
        cartId: cart.id,
        paymentMethod: addressHook.formData.paymentMethod,
        shippingMethodCode: shippingHook.selectedShippingMethod,
        ...(couponHook.appliedCoupon && { couponCode: couponHook.appliedCoupon.code }),
        email: addressHook.formData.email || addressHook.user?.email || undefined,
        sessionId: useCartStore.getState().sessionId || undefined,
      };

      if (addressHook.selectedAddressId && !addressHook.useNewAddress) {
        orderData.shippingAddressId = addressHook.selectedAddressId;
      } else {
        const syntheticEmail = addressHook.formData.phone
          ? `${addressHook.formData.phone.replace(/\\D/g, "")}@no-email.lumi`
          : undefined;
        orderData.email = addressHook.formData.email || addressHook.user?.email || syntheticEmail;
        orderData.newShippingAddress = {
          name: addressHook.formData.name,
          phone: addressHook.formData.phone,
          address1: addressHook.formData.address1,
          address2: addressHook.formData.ward,
          city: "",
          province: addressHook.formData.city,
        };
      }

      const response = await backendAPI.createOrder(orderData);
      const order = response.order;

      sessionStorage.setItem("orderEmail", addressHook.formData.email || addressHook.user?.email || "");

      if (addressHook.formData.paymentMethod === "vnpay") {
        try {
          const paymentResponse = await backendAPI.createVNPayPayment({
            orderId: order.id,
            amount: parseFloat(order.total),
            orderInfo: `Thanh toán đơn hàng ${order.orderNumber}`,
            returnUrl: `${window.location.origin}/checkout/result?method=vnpay`,
          });
          if (paymentResponse.success && paymentResponse.paymentUrl) {
            window.location.href = paymentResponse.paymentUrl;
            return;
          } else {
            throw new Error("Không thể tạo liên kết thanh toán VNPay");
          }
        } catch (paymentErr: any) {
          console.error("VNPay payment error:", paymentErr);
          toast.error("Lỗi tạo thanh toán VNPay. Đơn hàng đã được tạo, vui lòng thanh toán sau.");
          router.replace(`/order-success/${order.orderNumber}`);
          return;
        }
      }

      if (addressHook.formData.paymentMethod === "momo") {
        try {
          const paymentResponse = await backendAPI.createMoMoPayment({
            orderId: order.id,
            amount: parseFloat(order.total),
            orderInfo: `Thanh toán đơn hàng ${order.orderNumber}`,
            returnUrl: `${window.location.origin}/checkout/result?method=momo`,
          });
          if (paymentResponse.success && paymentResponse.payUrl) {
            window.location.href = paymentResponse.payUrl;
            return;
          } else {
            throw new Error("Không thể tạo liên kết thanh toán MoMo");
          }
        } catch (paymentErr: any) {
          console.error("MoMo payment error:", paymentErr);
          toast.error("Lỗi tạo thanh toán MoMo. Đơn hàng đã được tạo, vui lòng thanh toán sau.");
          router.replace(`/order-success/${order.orderNumber}`);
          return;
        }
      }

      if (addressHook.formData.paymentMethod === "sepay") {
        try {
          const paymentResponse = await backendAPI.createSePayPayment({
            orderId: order.id,
          });
          if (paymentResponse.success) {
            router.replace(paymentResponse.checkoutURL || `/order-success/${order.orderNumber}`);
            return;
          }
          throw new Error("Không thể ghi nhận phương thức thanh toán SePay");
        } catch (paymentErr: any) {
          console.error("SePay payment error:", paymentErr);
          toast.error("Lỗi khi ghi nhận phương thức thanh toán. Vui lòng thử lại sau.");
          router.replace(`/order-success/${order.orderNumber}`);
          return;
        }
      }

      router.replace(`/order-success/${order.orderNumber}`);
    } catch (err: any) {
      console.error("Error creating order:", err);
      setError(err.message || "Có lỗi xảy ra khi đặt hàng. Vui lòng thử lại.");
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Mobile Header: Logo */}
      <div className="lg:hidden w-full px-4 sm:px-6 py-6 bg-white flex justify-center border-b border-gray-200">
        <Link href="/">
          <Image src="/LUMI.svg" alt="LUMI Logo" width={100} height={32} />
        </Link>
      </div>

      {/* Mobile Order Summary Accordion */}
      <div className="lg:hidden w-full bg-gray-50 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setIsOrderSummaryOpen(!isOrderSummaryOpen)}
          className="flex items-center justify-between w-full px-4 sm:px-6 py-4 text-blue-600 hover:text-blue-700 transition-colors bg-gray-50"
        >
          <span className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" />
            <span className="text-sm font-medium">
              {isOrderSummaryOpen ? "Ẩn thông tin đơn hàng" : "Hiển thị thông tin đơn hàng"}
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform ${isOrderSummaryOpen ? "rotate-180" : ""}`} />
          </span>
          <span className="text-lg font-medium text-gray-900">
            {formatVND((cart.totalPrice || 0) + shippingHook.shippingFee - couponHook.couponDiscount)}
          </span>
        </button>

        {isOrderSummaryOpen && (
          <div className="px-4 sm:px-6 pb-6 pt-2 border-t border-gray-200">
            <OrderSummary
              cart={cart}
              shippingFee={shippingHook.shippingFee}
              couponCode={couponHook.couponCode}
              setCouponCode={couponHook.setCouponCode}
              appliedCoupon={couponHook.appliedCoupon}
              couponDiscount={couponHook.couponDiscount}
              isValidatingCoupon={couponHook.isValidatingCoupon}
              couponError={couponHook.couponError}
              handleApplyCoupon={couponHook.handleApplyCoupon}
              handleRemoveCoupon={couponHook.handleRemoveCoupon}
            />
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col lg:flex-row min-h-screen">
        {/* Left Column (55% on lg) */}
        <div className="w-full lg:w-[55%] xl:w-[55%] py-6 lg:py-16 lg:pr-8 xl:pr-16 flex justify-end bg-white">
          <div className="max-w-2xl w-full px-4 sm:px-6 lg:px-0">
            {/* Desktop Header: Logo */}
            <div className="hidden lg:block mb-8">
              <Link href="/">
                <Image src="/LUMI.svg" alt="LUMI Logo" width={120} height={40} className="mb-6" />
              </Link>
            </div>
            {/* Breadcrumbs */}
            <div className="flex items-center text-sm text-gray-500 mb-6 lg:mb-8">
              <Link href="/cart" className="hover:text-black transition-colors">Giỏ hàng</Link>
              <ChevronRight className="w-4 h-4 mx-2" />
              <span className="font-medium text-black">Thông tin giao hàng</span>
            </div>

            <div className="space-y-6">
              {error && (
                <div className="rounded-md border border-red-300 bg-red-50 p-4">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              <AddressSection
                user={addressHook.user}
                isLoadingAddresses={addressHook.isLoadingAddresses}
                addressesData={addressHook.addressesData}
                selectedAddressId={addressHook.selectedAddressId}
                setSelectedAddressId={addressHook.setSelectedAddressId}
                useNewAddress={addressHook.useNewAddress}
                setUseNewAddress={addressHook.setUseNewAddress}
                isEditingAddress={addressHook.isEditingAddress}
                setIsEditingAddress={addressHook.setIsEditingAddress}
                setEditingAddressData={addressHook.setEditingAddressData}
                setIsEditModalOpen={addressHook.setIsEditModalOpen}
                formData={addressHook.formData}
                handleInputChange={addressHook.handleInputChange}
                vnUnits={vnUnits}
                getWards={getWards}
              />

              <ShippingMethodSection
                isLoadingShipping={shippingHook.isLoadingShipping}
                activeProvince={activeProvince}
                applicableShippingMethods={shippingHook.applicableShippingMethods}
                selectedShippingMethod={shippingHook.selectedShippingMethod}
                handleShippingMethodChange={shippingHook.handleShippingMethodChange}
              />

              <PaymentMethodSection
                paymentMethod={addressHook.formData.paymentMethod}
                handlePaymentMethodChange={addressHook.handlePaymentMethodChange}
              />
            </div>

            {/* Submit & Footer Actions */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between border-t pt-6 gap-4">
              <Link href="/cart" className="text-sm text-gray-600 hover:text-black hidden sm:block transition-colors">
                ← Quay lại giỏ hàng
              </Link>
              <button
                type="submit"
                disabled={isSubmitting || !shippingHook.selectedShippingMethod}
                className="w-full sm:w-auto rounded-md bg-black px-8 py-4 text-white font-medium hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {isSubmitting
                  ? "Đang xử lý..."
                  : addressHook.formData.paymentMethod === "sepay"
                    ? "Đặt hàng & Thanh toán"
                    : "Hoàn tất đơn hàng"}
              </button>
            </div>
            
            <div className="mt-8 border-t pt-4 text-xs text-gray-500 text-center sm:text-left">
              Powered by LUMI Eyewear
            </div>
          </div>
        </div>

        {/* Right Column (45% on lg) - Hidden on mobile */}
        <div className="hidden lg:flex w-full lg:w-[45%] xl:w-[45%] bg-gray-50 border-l border-gray-200 py-10 lg:py-16 lg:pl-8 xl:pl-16 justify-start">
          <div className="max-w-md w-full px-4 sm:px-6 lg:px-0 sticky top-0 h-fit">
            <OrderSummary
              cart={cart}
              shippingFee={shippingHook.shippingFee}
              couponCode={couponHook.couponCode}
              setCouponCode={couponHook.setCouponCode}
              appliedCoupon={couponHook.appliedCoupon}
              couponDiscount={couponHook.couponDiscount}
              isValidatingCoupon={couponHook.isValidatingCoupon}
              couponError={couponHook.couponError}
              handleApplyCoupon={couponHook.handleApplyCoupon}
              handleRemoveCoupon={couponHook.handleRemoveCoupon}
            />
          </div>
        </div>
      </form>

      <EditAddressModal
        isEditModalOpen={addressHook.isEditModalOpen}
        setIsEditModalOpen={addressHook.setIsEditModalOpen}
        editingAddressData={addressHook.editingAddressData}
        setEditingAddressData={addressHook.setEditingAddressData}
        updateAddress={addressHook.updateAddress}
        vnUnits={vnUnits}
      />
    </>
  );
}
