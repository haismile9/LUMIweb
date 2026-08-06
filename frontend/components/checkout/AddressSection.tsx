import Link from "next/link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AddressSectionProps {
  user: any;
  isLoadingAddresses: boolean;
  addressesData: any;
  selectedAddressId: string;
  setSelectedAddressId: (id: string) => void;
  useNewAddress: boolean;
  setUseNewAddress: (val: boolean) => void;
  isEditingAddress: boolean;
  setIsEditingAddress: (val: boolean) => void;
  setEditingAddressData: (data: any) => void;
  setIsEditModalOpen: (val: boolean) => void;
  formData: any;
  handleInputChange: (e: any) => void;
  vnUnits: any[];
  getWards: (provinceName: string) => any[];
  validationErrors?: Record<string, string>;
}

export default function AddressSection({
  user,
  isLoadingAddresses,
  addressesData,
  selectedAddressId,
  setSelectedAddressId,
  useNewAddress,
  setUseNewAddress,
  isEditingAddress,
  setIsEditingAddress,
  setEditingAddressData,
  setIsEditModalOpen,
  formData,
  handleInputChange,
  vnUnits,
  getWards,
  validationErrors = {},
}: AddressSectionProps) {
  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Thông tin giao hàng</h2>
        {!user && (
          <span className="text-sm text-gray-600 block">
            Bạn đã có tài khoản?{" "}
            <Link href="/login" className="text-blue-600 font-medium hover:underline">
              Đăng nhập
            </Link>
          </span>
        )}
      </div>

      {/* Loading state */}
      {user && isLoadingAddresses && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">Đang tải địa chỉ đã lưu...</p>
        </div>
      )}

      {/* Info message when logged in but no addresses */}
      {user && !isLoadingAddresses && (!addressesData?.data || addressesData.data.length === 0) && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-sm text-amber-800 mb-2">💡 Bạn chưa có địa chỉ đã lưu.</p>
          <p className="text-xs text-amber-700">
            Sau khi đặt hàng, bạn có thể lưu địa chỉ trong{" "}
            <Link href="/account/addresses" className="underline font-medium">
              Tài khoản
            </Link>{" "}
            để checkout nhanh hơn lần sau.
          </p>
        </div>
      )}

      {/* Saved Addresses Section */}
      {user && !isLoadingAddresses && addressesData?.data && addressesData.data.length > 0 && (
        <div className="mb-6">
          <Select
            value={useNewAddress ? "new" : selectedAddressId}
            onValueChange={(val) => {
              if (val === "new") {
                setUseNewAddress(true);
                setSelectedAddressId("");
                setIsEditingAddress(true);
              } else {
                setSelectedAddressId(val);
              }
            }}
          >
            <SelectTrigger className="w-full bg-white text-black border border-gray-300 h-auto min-h-[46px] py-2 px-3 text-sm focus:ring-1 focus:ring-[#197bbd] focus:border-[#197bbd] focus:outline-none text-left">
              <SelectValue placeholder="Chọn địa chỉ đã lưu trữ" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new" className="font-medium text-blue-600">
                + Nhập địa chỉ giao hàng mới
              </SelectItem>
              {addressesData.data.map((address: any) => {
                const label = `${address.phone ? address.phone + ', ' : ''}${address.address1}${address.address2 ? ', ' + address.address2 : ''}, ${address.city}, ${address.province}, ${address.country}`;
                return (
                  <SelectItem key={address.id} value={address.id}>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span>{label}</span>
                        {address.isDefault && (
                          <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded font-medium leading-none">
                            Mặc định
                          </span>
                        )}
                      </div>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Address Form Fields */}
      <div className="space-y-3">
        <div className="relative">
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            disabled={!!selectedAddressId}
            placeholder="Họ và tên"
            className={`peer w-full rounded-md border px-3 pb-2 pt-5 text-sm focus:outline-none focus:ring-1 transition-colors placeholder-transparent disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed ${
              validationErrors.name 
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                : 'border-gray-300 focus:border-[#197bbd] focus:ring-[#197bbd]'
            }`}
          />
          <label
            htmlFor="name"
            className={`absolute left-3 top-2 text-xs transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-placeholder-shown:text-gray-500 peer-focus:top-2 peer-focus:text-xs cursor-text ${
              validationErrors.name ? 'text-red-500 peer-focus:text-red-500' : 'text-gray-500 peer-focus:text-[#197bbd]'
            }`}
          >
            Họ và tên
          </label>
          {validationErrors.name && <p className="text-red-500 text-sm mt-1 px-1">{validationErrors.name}</p>}
        </div>

        <div className="grid grid-cols-10 gap-3">
          <div className="relative col-span-7">
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              disabled={!!selectedAddressId}
              placeholder="Email (không bắt buộc)"
              className={`peer w-full rounded-md border px-3 pb-2 pt-5 text-sm focus:outline-none focus:ring-1 transition-colors placeholder-transparent disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed ${
                validationErrors.email 
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                  : 'border-gray-300 focus:border-[#197bbd] focus:ring-[#197bbd]'
              }`}
            />
            <label
              htmlFor="email"
              className={`absolute left-3 top-2 text-xs transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-placeholder-shown:text-gray-500 peer-focus:top-2 peer-focus:text-xs cursor-text ${
                validationErrors.email ? 'text-red-500 peer-focus:text-red-500' : 'text-gray-500 peer-focus:text-[#197bbd]'
              }`}
            >
              Email (không bắt buộc)
            </label>
            {validationErrors.email && <p className="text-red-500 text-sm mt-1 px-1">{validationErrors.email}</p>}
          </div>
          <div className="relative col-span-3">
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              disabled={!!selectedAddressId}
              placeholder="Số điện thoại"
              className={`peer w-full rounded-md border px-3 pb-2 pt-5 text-sm focus:outline-none focus:ring-1 transition-colors placeholder-transparent disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed ${
                validationErrors.phone 
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                  : 'border-gray-300 focus:border-[#197bbd] focus:ring-[#197bbd]'
              }`}
            />
            <label
              htmlFor="phone"
              className={`absolute left-3 top-2 text-xs transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-placeholder-shown:text-gray-500 peer-focus:top-2 peer-focus:text-xs cursor-text ${
                validationErrors.phone ? 'text-red-500 peer-focus:text-red-500' : 'text-gray-500 peer-focus:text-[#197bbd]'
              }`}
            >
              Số điện thoại
            </label>
            {validationErrors.phone && <p className="text-red-500 text-sm mt-1 px-1">{validationErrors.phone}</p>}
          </div>
        </div>

        <div className="pt-2 pb-1">
          <h3 className="text-base font-semibold text-gray-900">Địa chỉ giao hàng</h3>
        </div>

        <div className="relative">
          <input
            type="text"
            id="address1"
            name="address1"
            value={formData.address1}
            onChange={handleInputChange}
            disabled={!!selectedAddressId}
            placeholder="Địa chỉ cụ thể"
            className={`peer w-full rounded-md border px-3 pb-2 pt-5 text-sm focus:outline-none focus:ring-1 transition-colors placeholder-transparent disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed ${
              validationErrors.address1 
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                : 'border-gray-300 focus:border-[#197bbd] focus:ring-[#197bbd]'
            }`}
          />
          <label
            htmlFor="address1"
            className={`absolute left-3 top-2 text-xs transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-placeholder-shown:text-gray-500 peer-focus:top-2 peer-focus:text-xs cursor-text ${
              validationErrors.address1 ? 'text-red-500 peer-focus:text-red-500' : 'text-gray-500 peer-focus:text-[#197bbd]'
            }`}
          >
            Địa chỉ cụ thể
          </label>
          {validationErrors.address1 && <p className="text-red-500 text-sm mt-1 px-1">{validationErrors.address1}</p>}
        </div>

        <div className="flex gap-3">
          <div className="relative w-1/2">
            <Select
              value={formData.city}
              onValueChange={(val) => handleInputChange({ target: { name: 'city', value: val } } as any)}
              disabled={!!selectedAddressId}
            >
              <SelectTrigger className={`w-full bg-white text-black border h-[46px] text-sm focus:ring-1 focus:outline-none disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed ${formData.city ? 'pb-1 pt-5' : ''} ${
                validationErrors.city 
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                  : 'border-gray-300 focus:border-[#197bbd] focus:ring-[#197bbd]'
              }`}>
                {formData.city ? <SelectValue /> : <span className={validationErrors.city ? "text-red-500" : "text-gray-500"}>Tỉnh / thành</span>}
              </SelectTrigger>
              <SelectContent>
                {vnUnits.map((p) => (
                  <SelectItem key={p.Code} value={p.Name}>
                    {p.Name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formData.city && (
              <label className={`absolute left-3 top-2 text-xs pointer-events-none ${validationErrors.city ? 'text-red-500' : 'text-gray-500'}`}>
                Tỉnh / thành
              </label>
            )}
            {validationErrors.city && <p className="text-red-500 text-sm mt-1 px-1">{validationErrors.city}</p>}
          </div>
          <div className="relative w-1/2">
            <Select
              value={formData.ward}
              onValueChange={(val) => handleInputChange({ target: { name: 'ward', value: val } } as any)}
              disabled={!formData.city || !!selectedAddressId}
            >
              <SelectTrigger className={`w-full bg-white text-black border h-[46px] text-sm focus:ring-1 focus:outline-none disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed ${formData.ward ? 'pb-1 pt-5' : ''} ${
                validationErrors.ward 
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                  : 'border-gray-300 focus:border-[#197bbd] focus:ring-[#197bbd]'
              }`}>
                {formData.ward ? <SelectValue /> : <span className={validationErrors.ward ? "text-red-500" : "text-gray-500"}>Phường/Xã</span>}
              </SelectTrigger>
              <SelectContent>
                {getWards(formData.city).map((w: any) => (
                  <SelectItem key={w.Code} value={w.FullName}>
                    {w.FullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formData.ward && (
              <label className={`absolute left-3 top-2 text-xs pointer-events-none ${validationErrors.ward ? 'text-red-500' : 'text-gray-500'}`}>
                Phường/Xã
              </label>
            )}
            {validationErrors.ward && <p className="text-red-500 text-sm mt-1 px-1">{validationErrors.ward}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
