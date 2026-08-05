const fs = require('fs');
const path = 'd:/Workspace/PROJECT/LUMIweb/frontend/components/checkout/checkout-form.tsx';
let content = fs.readFileSync(path, 'utf8');

const componentInsert = `const EditAddressSelects = ({ defaultValue, vnUnits }: { defaultValue: any, vnUnits: any[] }) => {
  const [city, setCity] = React.useState(defaultValue.city || "");
  const [district, setDistrict] = React.useState(defaultValue.province || "");
  const [ward, setWard] = React.useState(defaultValue.address2 || "");

  const getDistricts = (provinceName: string) => {
    const p = vnUnits.find((p) => p.name === provinceName);
    return p ? p.districts : [];
  };
  const getWards = (provinceName: string, districtName: string) => {
    const p = vnUnits.find((p) => p.name === provinceName);
    if (!p) return [];
    const d = p.districts.find((d) => d.name === districtName);
    return d ? d.wards : [];
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="edit-city" className="block text-sm font-medium mb-1">
            Tỉnh/Thành phố *
          </label>
          <select
            id="edit-city"
            name="city"
            required
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setDistrict("");
              setWard("");
            }}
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
          <label htmlFor="edit-province" className="block text-sm font-medium mb-1">
            Quận/Huyện *
          </label>
          <select
            id="edit-province"
            name="province"
            required
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              setWard("");
            }}
            disabled={!city}
            className="w-full rounded-md border border-gray-300 px-3 py-2 bg-white focus:border-black focus:outline-none focus:ring-1 focus:ring-black disabled:bg-gray-100"
          >
            <option value="">Chọn Quận/Huyện</option>
            {getDistricts(city).map((d: any) => (
              <option key={d.code} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="edit-address2" className="block text-sm font-medium mb-1">
          Phường/Xã *
        </label>
        <select
          id="edit-address2"
          name="address2"
          required
          value={ward}
          onChange={(e) => setWard(e.target.value)}
          disabled={!district}
          className="w-full rounded-md border border-gray-300 px-3 py-2 bg-white focus:border-black focus:outline-none focus:ring-1 focus:ring-black disabled:bg-gray-100"
        >
          <option value="">Chọn Phường/Xã</option>
          {getWards(city, district).map((w: any) => (
            <option key={w.code} value={w.name}>
              {w.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
};
`;

content = content.replace(/export default function CheckoutForm\(\) \{/, componentInsert + '\nexport default function CheckoutForm() {');

const modalRegex = /              <div>\s*<label\s*htmlFor="edit-address2"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<div className="flex justify-end space-x-4 mt-6">/;
const newModalInputs = `              <EditAddressSelects defaultValue={editingAddressData} vnUnits={vnUnits} />
              <div className="flex justify-end space-x-4 mt-6">`;
content = content.replace(modalRegex, newModalInputs);

fs.writeFileSync(path, content, 'utf8');
console.log('Done 2!');
