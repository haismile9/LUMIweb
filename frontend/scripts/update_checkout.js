const fs = require('fs');
const path = 'd:/Workspace/PROJECT/LUMIweb/frontend/components/checkout/checkout-form.tsx';
let content = fs.readFileSync(path, 'utf8');

const stateInsert = `  const [shippingMethods, setShippingMethods] = useState<any[]>([]);
  const [vnUnits, setVnUnits] = useState<any[]>([]);
  useEffect(() => {
    fetch('/vn_units.json')
      .then(res => res.json())
      .then(setVnUnits)
      .catch(console.error);
  }, []);

  const getDistricts = (provinceName: string) => {
    const p = vnUnits.find((p) => p.name === provinceName);
    return p ? p.districts : [];
  };
  const getWards = (provinceName: string, districtName: string) => {
    const p = vnUnits.find((p) => p.name === provinceName);
    if (!p) return [];
    const d = p.districts.find((d) => d.name === districtName);
    return d ? d.wards : [];
  };`;
content = content.replace('  const [shippingMethods, setShippingMethods] = useState<any[]>([]);', stateInsert);

content = content.replace(
`        // Auto-select first method
        if (activeMethods.length > 0 && !selectedShippingMethod) {
          setSelectedShippingMethod(activeMethods[0].code);
          setShippingFee(Number(activeMethods[0].price) || 0);
        }`,
''
);

const autoSelectInsert = `  // Auto-select shipping method based on province
  useEffect(() => {
    if (!shippingMethods.length) return;
    
    let activeProvince = "";
    if (useNewAddress || (!selectedAddressId && addresses.length === 0)) {
      activeProvince = formData.city;
    } else if (selectedAddressId) {
      const addr = addresses.find(a => a.id === selectedAddressId);
      if (addr) activeProvince = addr.city;
    }

    if (!activeProvince) return;

    const isHCM = activeProvince.toLowerCase().includes('hồ chí minh') || activeProvince.toLowerCase().includes('hcm');
    let targetMethod = null;
    
    if (isHCM) {
      targetMethod = shippingMethods.find(m => m.name.toLowerCase().includes('hcm') && !m.name.toLowerCase().includes('ngoài') && !m.name.toLowerCase().includes('ngoai'));
    } else {
      targetMethod = shippingMethods.find(m => m.name.toLowerCase().includes('ngoài hcm') || m.name.toLowerCase().includes('ngoai hcm'));
    }
    
    if (!targetMethod && shippingMethods.length > 0) {
       targetMethod = shippingMethods[0];
    }

    if (targetMethod) {
      setSelectedShippingMethod(targetMethod.code);
      setShippingFee(Number(targetMethod.price) || 0);
    }
  }, [formData.city, selectedAddressId, useNewAddress, addresses, shippingMethods]);

  // Update shipping fee when method changes`;
content = content.replace('  // Update shipping fee when method changes', autoSelectInsert);

const changeInsert = `  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updates: any = { [name]: value };
      if (name === "city") {
        updates.district = "";
        updates.ward = "";
      }
      if (name === "district") {
        updates.ward = "";
      }
      return { ...prev, ...updates };
    });
  };`;
content = content.replace(/  const handleInputChange = \([\s\S]*?\n  };\n/m, changeInsert + '\n');

const newInputs = `                      <div>
                        <label
                          htmlFor="city"
                          className="block text-sm font-medium mb-1 text-gray-700"
                        >
                          Tỉnh/Thành phố *
                        </label>
                        <select
                          id="city"
                          name="city"
                          required
                          value={formData.city}
                          onChange={handleInputChange}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 bg-white focus:border-black focus:outline-none focus:ring-1 focus:ring-black"
                        >
                          <option value="">Chọn Tỉnh/Thành</option>
                          {vnUnits.map((p) => (
                            <option key={p.code} value={p.name}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="district"
                          className="block text-sm font-medium mb-1 text-gray-700"
                        >
                          Quận/Huyện *
                        </label>
                        <select
                          id="district"
                          name="district"
                          required
                          value={formData.district}
                          onChange={handleInputChange}
                          disabled={!formData.city}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 bg-white focus:border-black focus:outline-none focus:ring-1 focus:ring-black disabled:bg-gray-100"
                        >
                          <option value="">Chọn Quận/Huyện</option>
                          {getDistricts(formData.city).map((d: any) => (
                            <option key={d.code} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="ward"
                          className="block text-sm font-medium mb-1 text-gray-700"
                        >
                          Phường/Xã *
                        </label>
                        <select
                          id="ward"
                          name="ward"
                          required
                          value={formData.ward}
                          onChange={handleInputChange}
                          disabled={!formData.district}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 bg-white focus:border-black focus:outline-none focus:ring-1 focus:ring-black disabled:bg-gray-100"
                        >
                          <option value="">Chọn Phường/Xã</option>
                          {getWards(formData.city, formData.district).map((w: any) => (
                            <option key={w.code} value={w.name}>
                              {w.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {!(useNewAddress`;
content = content.replace(/                      <div>\s*<label\s*htmlFor="city"[\s\S]*?\{\!\(useNewAddress/, newInputs);

fs.writeFileSync(path, content, 'utf8');
console.log('Done!');
