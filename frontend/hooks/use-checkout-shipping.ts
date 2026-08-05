import { useState, useEffect, useMemo, useRef } from "react";
import backendAPI from "@/lib/api/backend-api";

export function useCheckoutShipping(activeProvince: string) {
  const [shippingMethods, setShippingMethods] = useState<any[]>([]);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<string>("");
  const [shippingFee, setShippingFee] = useState<number>(0);
  const [isLoadingShipping, setIsLoadingShipping] = useState(false);

  // Load shipping methods on mount
  useEffect(() => {
    const loadShippingMethods = async () => {
      try {
        setIsLoadingShipping(true);
        const response = await backendAPI.getShippingMethods();
        const methodsArray = Array.isArray(response)
          ? response
          : (response as any).data || [];
        const activeMethods = methodsArray.filter((m: any) => m.isActive);
        setShippingMethods(activeMethods);
      } catch (err) {
        console.error("Error loading shipping methods:", err);
      } finally {
        setIsLoadingShipping(false);
      }
    };
    loadShippingMethods();
  }, []);

  // Track previous province to detect changes for auto-selection
  const prevProvinceRef = useRef(activeProvince);

  // Determine applicable shipping methods based on active province
  const applicableShippingMethods = useMemo(() => {
    if (!shippingMethods.length || !activeProvince) return [];
    
    const isHCM = activeProvince.toLowerCase().includes('hồ chí minh') || activeProvince.toLowerCase().includes('hcm');
    
    let filtered = [];
    if (isHCM) {
      // HCM sees ONLY HCM specific methods
      filtered = shippingMethods.filter(m => m.name.toLowerCase().includes('nội thành') || m.name.toLowerCase().includes('hcm'));
    } else {
      // Non-HCM sees ONLY Non-HCM methods
      filtered = shippingMethods.filter(m => !m.name.toLowerCase().includes('nội thành') && !m.name.toLowerCase().includes('hcm'));
    }

    if (filtered.length === 0 && shippingMethods.length > 0) {
      return shippingMethods;
    }
    
    return filtered;
  }, [shippingMethods, activeProvince]);

  // Auto-select shipping method based on province changes
  useEffect(() => {
    if (applicableShippingMethods.length === 0) {
      setSelectedShippingMethod("");
      setShippingFee(0);
      prevProvinceRef.current = activeProvince;
      return;
    }

    const provinceChanged = prevProvinceRef.current !== activeProvince;
    prevProvinceRef.current = activeProvince;

    const currentMethodValid = applicableShippingMethods.find(m => m.code === selectedShippingMethod);

    if (provinceChanged || !currentMethodValid) {
      const isHCM = activeProvince.toLowerCase().includes('hồ chí minh') || activeProvince.toLowerCase().includes('hcm');
      let bestMethod;
      
      if (isHCM) {
        bestMethod = applicableShippingMethods.find(m => m.name.toLowerCase().includes('nội thành') || m.name.toLowerCase().includes('hcm'));
      }
      
      if (!bestMethod) {
        bestMethod = applicableShippingMethods[0];
      }

      if (bestMethod) {
        setSelectedShippingMethod(bestMethod.code);
        setShippingFee(Number(bestMethod.price) || 0);
      }
    }
  }, [applicableShippingMethods, activeProvince, selectedShippingMethod]);

  // Update shipping fee when method changes
  useEffect(() => {
    if (selectedShippingMethod && shippingMethods.length > 0) {
      const method = shippingMethods.find(
        (m) => m.code === selectedShippingMethod,
      );
      if (method) {
        setShippingFee(Number(method.price) || 0);
      }
    }
  }, [selectedShippingMethod, shippingMethods]);

  const handleShippingMethodChange = (code: string) => {
    setSelectedShippingMethod(code);
  };

  return {
    shippingMethods,
    applicableShippingMethods,
    selectedShippingMethod,
    shippingFee,
    isLoadingShipping,
    handleShippingMethodChange,
  };
}
