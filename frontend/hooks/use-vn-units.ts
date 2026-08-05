import { useState, useEffect } from "react";

export function useVnUnits() {
  const [vnUnits, setVnUnits] = useState<any[]>([]);

  useEffect(() => {
    fetch('/vn_units.json')
      .then(res => res.json())
      .then(setVnUnits)
      .catch(console.error);
  }, []);

  const getWards = (provinceName: string) => {
    const p = vnUnits.find((p) => p.Name === provinceName);
    return p ? p.Wards : [];
  };

  return { vnUnits, getWards };
}
