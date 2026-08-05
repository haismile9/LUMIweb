import { formatVND } from "@/lib/format-currency";

interface ShippingMethodSectionProps {
  isLoadingShipping: boolean;
  activeProvince: string;
  applicableShippingMethods: any[];
  selectedShippingMethod: string;
  handleShippingMethodChange: (code: string) => void;
}

export default function ShippingMethodSection({
  isLoadingShipping,
  activeProvince,
  applicableShippingMethods,
  selectedShippingMethod,
  handleShippingMethodChange,
}: ShippingMethodSectionProps) {
  return (
    <div className="w-full">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Phương thức vận chuyển</h2>
      {isLoadingShipping ? (
        <div className="p-4 text-center text-gray-500">
          Đang tải phương thức vận chuyển...
        </div>
      ) : !activeProvince ? (
        <div className="flex flex-col items-center justify-center p-8 text-center border rounded-lg border-gray-200 bg-white">
          <svg
            className="w-24 h-24 text-gray-300 mb-4"
            viewBox="0 0 64 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M16 16 L24 6 H40 L48 16" />
            <rect x="16" y="16" width="32" height="24" rx="2" />
            <path d="M32 6 V16" />
            <path d="M20 32 H28" />
            <path d="M20 36 H32" />
          </svg>
          <p className="text-gray-500 font-medium text-sm">
            Vui lòng chọn tỉnh / thành để có danh sách phương thức vận chuyển.
          </p>
        </div>
      ) : applicableShippingMethods.length === 0 ? (
        <div className="p-4 text-center text-gray-500">
          Không có phương thức vận chuyển khả dụng
        </div>
      ) : (
        <div className="space-y-3">
          {applicableShippingMethods.map((method) => (
            <label
              key={method.code}
              className={`flex items-start gap-3 p-4 border rounded-lg cursor-pointer transition-all ${
                selectedShippingMethod === method.code
                  ? "border-black bg-gray-50 shadow-sm"
                  : "border-gray-200 hover:border-gray-400 hover:bg-gray-50"
              }`}
            >
              <input
                type="radio"
                name="shippingMethod"
                value={method.code}
                checked={selectedShippingMethod === method.code}
                onChange={() => handleShippingMethodChange(method.code)}
                className="mt-1"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{method.name}</span>
                  <span className="font-semibold text-blue-600">
                    {formatVND(Number(method.price) || 0)}
                  </span>
                </div>
                {method.description && (
                  <p className="text-sm text-gray-600 mt-1">{method.description}</p>
                )}
                {method.estimatedDays && (
                  <p className="text-xs text-gray-500 mt-1">
                    Thời gian dự kiến:{" "}
                    {method.estimatedDaysMax
                      ? `${method.estimatedDays} - ${method.estimatedDaysMax}`
                      : method.estimatedDays}{" "}
                    ngày
                  </p>
                )}
              </div>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
