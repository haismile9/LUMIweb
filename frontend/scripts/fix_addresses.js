const fs = require('fs');
const path = 'd:/Workspace/PROJECT/LUMIweb/frontend/components/checkout/checkout-form.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/addresses\.length === 0/g, '(addressesData?.data || []).length === 0');
content = content.replace(/addresses\.find/g, '(addressesData?.data || []).find');
content = content.replace(/addresses, shippingMethods/g, 'addressesData, shippingMethods');

fs.writeFileSync(path, content, 'utf8');
