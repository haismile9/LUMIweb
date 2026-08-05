const fs = require('fs');
const path = 'd:/Workspace/PROJECT/LUMIweb/frontend/components/checkout/checkout-form.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Add Shadcn Select imports if not present
if (!content.includes('@/components/ui/select')) {
    const importStr = \import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";\n\;
    content = content.replace(/import {.*?}.*?from "lucide-react";/, match => match + '\n' + importStr);
}

// 2. We need to handle onChange for Shadcn Select.
// Native select gives e.target.value. Shadcn Select's onValueChange gives the string directly.
// In AddressSelects:
const newEditSelects = 
        <div>
          <label htmlFor="edit-city" className="block text-sm font-medium mb-1">
            T?nh/Thành ph? *
          </label>
          <Select
            value={city}
            onValueChange={(value) => {
              setCity(value);
              setDistrict("");
              setWard("");
            }}
          >
            <SelectTrigger className="w-full bg-white text-black">
              <SelectValue placeholder="Ch?n T?nh/Thành" />
            </SelectTrigger>
            <SelectContent>
              {vnUnits.map((p) => (
                <SelectItem key={p.code} value={p.name}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label htmlFor="edit-province" className="block text-sm font-medium mb-1">
            Qu?n/Huy?n *
          </label>
          <Select
            value={district}
            onValueChange={(value) => {
              setDistrict(value);
              setWard("");
            }}
            disabled={!city}
          >
            <SelectTrigger className="w-full bg-white text-black disabled:opacity-50">
              <SelectValue placeholder="Ch?n Qu?n/Huy?n" />
            </SelectTrigger>
            <SelectContent>
              {getDistricts(city).map((d: any) => (
                <SelectItem key={d.code} value={d.name}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <label htmlFor="edit-address2" className="block text-sm font-medium mb-1">
          Phu?ng/Xã *
        </label>
        <Select
          value={ward}
          onValueChange={setWard}
          disabled={!district}
        >
          <SelectTrigger className="w-full bg-white text-black disabled:opacity-50">
            <SelectValue placeholder="Ch?n Phu?ng/Xã" />
          </SelectTrigger>
          <SelectContent>
            {getWards(city, district).map((w: any) => (
              <SelectItem key={w.code} value={w.name}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>;

content = content.replace(/        <div>\s*<label htmlFor="edit-city"[\s\S]*?<\/select>\s*<\/div>\s*<\/div>\s*<div>\s*<label htmlFor="edit-address2"[\s\S]*?<\/select>\s*<\/div>/, newEditSelects);

// 3. Main checkout form replacements
const newMainSelects =                       <div>
                        <label
                          htmlFor="city"
                          className="block text-sm font-medium mb-1 text-gray-700"
                        >
                          T?nh/Thành ph? *
                        </label>
                        <Select
                          value={formData.city}
                          onValueChange={(val) => handleInputChange({ target: { name: 'city', value: val } } as any)}
                        >
                          <SelectTrigger className="w-full bg-white text-black">
                            <SelectValue placeholder="Ch?n T?nh/Thành" />
                          </SelectTrigger>
                          <SelectContent>
                            {vnUnits.map((p) => (
                              <SelectItem key={p.code} value={p.name}>
                                {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label
                          htmlFor="district"
                          className="block text-sm font-medium mb-1 text-gray-700"
                        >
                          Qu?n/Huy?n *
                        </label>
                        <Select
                          value={formData.district}
                          onValueChange={(val) => handleInputChange({ target: { name: 'district', value: val } } as any)}
                          disabled={!formData.city}
                        >
                          <SelectTrigger className="w-full bg-white text-black disabled:opacity-50">
                            <SelectValue placeholder="Ch?n Qu?n/Huy?n" />
                          </SelectTrigger>
                          <SelectContent>
                            {getDistricts(formData.city).map((d: any) => (
                              <SelectItem key={d.code} value={d.name}>
                                {d.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label
                          htmlFor="ward"
                          className="block text-sm font-medium mb-1 text-gray-700"
                        >
                          Phu?ng/Xã *
                        </label>
                        <Select
                          value={formData.ward}
                          onValueChange={(val) => handleInputChange({ target: { name: 'ward', value: val } } as any)}
                          disabled={!formData.district}
                        >
                          <SelectTrigger className="w-full bg-white text-black disabled:opacity-50">
                            <SelectValue placeholder="Ch?n Phu?ng/Xã" />
                          </SelectTrigger>
                          <SelectContent>
                            {getWards(formData.city, formData.district).map((w: any) => (
                              <SelectItem key={w.code} value={w.name}>
                                {w.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>;

content = content.replace(/                      <div>\s*<label\s*htmlFor="city"[\s\S]*?<\/select>\s*<\/div>\s*<div>\s*<label\s*htmlFor="district"[\s\S]*?<\/select>\s*<\/div>\s*<div>\s*<label\s*htmlFor="ward"[\s\S]*?<\/select>\s*<\/div>/, newMainSelects);

fs.writeFileSync(path, content, 'utf8');
