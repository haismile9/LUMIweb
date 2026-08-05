import { useState } from "react";
import backendAPI from "@/lib/api/backend-api";
import { toast } from "sonner";

export function useCheckoutCoupon(totalPrice: number) {
  const [couponCode, setCouponCode] = useState<string>("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponDiscount, setCouponDiscount] = useState<number>(0);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string>("");

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError("Vui lòng nhập mã giảm giá");
      return;
    }

    try {
      setIsValidatingCoupon(true);
      setCouponError("");
      const response = await backendAPI.validateCoupon(
        couponCode.trim(),
        totalPrice || 0,
      );

      if (response.isValid && response.coupon) {
        setAppliedCoupon(response.coupon);
        setCouponDiscount(response.discountAmount || 0);
        toast.success(`Áp dụng mã "${response.coupon.code}" thành công!`);
      } else {
        setCouponError(response.message || "Mã giảm giá không hợp lệ");
        setAppliedCoupon(null);
        setCouponDiscount(0);
      }
    } catch (err: any) {
      setCouponError(err.message || "Không thể kiểm tra mã giảm giá");
      setAppliedCoupon(null);
      setCouponDiscount(0);
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode("");
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setCouponError("");
    toast.info("Đã bỏ mã giảm giá");
  };

  return {
    couponCode,
    setCouponCode,
    appliedCoupon,
    couponDiscount,
    isValidatingCoupon,
    couponError,
    handleApplyCoupon,
    handleRemoveCoupon,
  };
}
