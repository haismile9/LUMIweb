import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface EditAddressModalProps {
  isEditModalOpen: boolean;
  setIsEditModalOpen: (val: boolean) => void;
  editingAddressData: any;
  setEditingAddressData: (val: any) => void;
  updateAddress: (data: any) => Promise<any>;
  vnUnits: any[];
}

const EditAddressSelects = ({ defaultValue, vnUnits }: { defaultValue: any, vnUnits: any[] }) => {
  const [city, setCity] = useState(defaultValue.city || "");
  const [ward, setWard] = useState(defaultValue.address2 || "");

  const getWards = (provinceName: string) => {
    const p = vnUnits.find((p) => p.Name === provinceName);
    return p ? p.Wards : [];
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="edit-city" className="block text-sm font-medium mb-1">
            Tỉnh/Thành phố *
          </label>
          <input type="hidden" name="city" value={city} />
          <Select
            value={city}
            onValueChange={(value) => {
              setCity(value);
              setWard("");
            }}
          >
            <SelectTrigger className="w-full bg-white text-black">
              <SelectValue placeholder="Chọn Tỉnh/Thành" />
            </SelectTrigger>
            <SelectContent>
              {vnUnits.map((p) => (
                <SelectItem key={p.Code} value={p.Name}>
                  {p.Name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label htmlFor="edit-address2" className="block text-sm font-medium mb-1">
            Phường/Xã *
          </label>
          <input type="hidden" name="address2" value={ward} />
          <Select
            value={ward}
            onValueChange={setWard}
            disabled={!city}
          >
            <SelectTrigger className="w-full bg-white text-black disabled:opacity-50">
              <SelectValue placeholder="Chọn Phường/Xã" />
            </SelectTrigger>
            <SelectContent>
              {getWards(city).map((w: any) => (
                <SelectItem key={w.Code} value={w.FullName}>
                  {w.FullName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </>
  );
};

export default function EditAddressModal({
  isEditModalOpen,
  setIsEditModalOpen,
  editingAddressData,
  setEditingAddressData,
  updateAddress,
  vnUnits,
}: EditAddressModalProps) {
  return (
    <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa địa chỉ</DialogTitle>
          <DialogDescription>
            Cập nhật thông tin địa chỉ giao hàng của bạn
          </DialogDescription>
        </DialogHeader>

        {editingAddressData && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              e.stopPropagation();
              const formData = new FormData(e.currentTarget);

              try {
                await updateAddress({
                  id: editingAddressData.id,
                  name: formData.get("name") as string,
                  address1: formData.get("address1") as string,
                  address2: formData.get("address2") as string,
                  city: formData.get("city") as string,
                  province: formData.get("province") as string,
                  phone: formData.get("phone") as string,
                  isDefault: editingAddressData.isDefault,
                });

                toast.success("Cập nhật địa chỉ thành công!");
                setIsEditModalOpen(false);
                setEditingAddressData(null);
              } catch (error: any) {
                toast.error(error?.message || "Không thể cập nhật địa chỉ");
              }
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="edit-name" className="block text-sm font-medium mb-1">
                Họ và tên *
              </label>
              <input
                type="text"
                id="edit-name"
                name="name"
                required
                defaultValue={editingAddressData.name}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div>
              <label htmlFor="edit-phone" className="block text-sm font-medium mb-1">
                Số điện thoại *
              </label>
              <input
                type="tel"
                id="edit-phone"
                name="phone"
                required
                defaultValue={editingAddressData.phone}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div>
              <label htmlFor="edit-address1" className="block text-sm font-medium mb-1">
                Địa chỉ *
              </label>
              <input
                type="text"
                id="edit-address1"
                name="address1"
                required
                defaultValue={editingAddressData.address1}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <EditAddressSelects defaultValue={editingAddressData} vnUnits={vnUnits} />

            <div className="flex justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingAddressData(null);
                }}
                className="px-4 py-2 rounded-md border hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-black text-white hover:bg-gray-800"
              >
                Lưu thay đổi
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
