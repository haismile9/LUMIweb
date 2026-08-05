interface PaymentMethodSectionProps {
  paymentMethod: string;
  handlePaymentMethodChange: (method: string) => void;
}

export default function PaymentMethodSection({
  paymentMethod,
  handlePaymentMethodChange,
}: PaymentMethodSectionProps) {
  return (
    <div className="w-full">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Phương thức thanh toán</h2>
      <div className="space-y-3">
        <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
          <input
            type="radio"
            name="paymentMethod"
            value="cod"
            checked={paymentMethod === "cod"}
            onChange={(e) => handlePaymentMethodChange(e.target.value)}
            className="mt-1"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-medium">Thanh toán khi nhận hàng (COD)</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Thanh toán bằng tiền mặt khi nhận hàng.
            </p>
          </div>
        </label>

        <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
          <input
            type="radio"
            name="paymentMethod"
            value="sepay"
            checked={paymentMethod === "sepay"}
            onChange={(e) => handlePaymentMethodChange(e.target.value)}
            className="mt-1"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-medium">Chuyển khoản ngân hàng (VietQR)</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Thanh toan chuyen khoan ngan hang qua cong SePay.
            </p>
          </div>
        </label>
      </div>
    </div>
  );
}
