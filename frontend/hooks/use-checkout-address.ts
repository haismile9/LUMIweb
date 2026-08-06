import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/auth-store";
import { useGetAddresses, useUpdateAddress } from "@/hooks/use-addresses-query";

export function useCheckoutAddress() {
  const user = useAuthStore((state) => state.user);
  
  const { data: addressesData, isLoading: isLoadingAddresses } =
    useGetAddresses({
      enabled: !!user,
    });

  const { mutateAsync: updateAddress, isPending: isUpdatingAddress } =
    useUpdateAddress();

  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingAddressData, setEditingAddressData] = useState<any>(null);

  const [formData, setFormData] = useState({
    email: "",
    phone: "",
    name: "",
    address1: "",
    ward: "",
    city: "",
    paymentMethod: "cod",
  });

  // Auto-fill user info when logged in
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        email: user.email || prev.email,
        phone: user.phone || prev.phone,
        name: user.name || prev.name,
      }));
    }
  }, [user]);

  // Auto-select default address (or first address) when logged in
  useEffect(() => {
    if (
      addressesData?.data &&
      addressesData.data.length > 0 &&
      !selectedAddressId &&
      !useNewAddress
    ) {
      const defaultAddress = addressesData.data.find(
        (addr: any) => addr.isDefault === true,
      ) || addressesData.data[0];
      
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress.id);
      }
    }
  }, [addressesData, selectedAddressId, useNewAddress]);

  // Auto-fill address when selected
  useEffect(() => {
    if (selectedAddressId && addressesData?.data) {
      const address = addressesData.data.find(
        (addr: any) => addr.id === selectedAddressId,
      );
      if (address) {
        setFormData((prev) => ({
          ...prev,
          name: address.name || prev.name,
          address1: address.address1 || prev.address1,
          ward: address.address2 || prev.ward,
          city: address.province || address.city || prev.city,
          phone: address.phone || prev.phone,
        }));
        setUseNewAddress(false);
        setIsEditingAddress(false);
      }
    }
  }, [selectedAddressId, addressesData]);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updates: any = { [name]: value };
      if (name === "city") {
        updates.ward = "";
      }
      return { ...prev, ...updates };
    });
  };

  const handlePaymentMethodChange = (method: string) => {
    setFormData((prev) => ({ ...prev, paymentMethod: method }));
  };

  return {
    user,
    addressesData,
    isLoadingAddresses,
    selectedAddressId,
    setSelectedAddressId,
    useNewAddress,
    setUseNewAddress,
    isEditingAddress,
    setIsEditingAddress,
    isEditModalOpen,
    setIsEditModalOpen,
    editingAddressData,
    setEditingAddressData,
    formData,
    handleInputChange,
    handlePaymentMethodChange,
    updateAddress,
    isUpdatingAddress,
  };
}
