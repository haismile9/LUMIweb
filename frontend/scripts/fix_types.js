const fs = require('fs');
const path = 'd:/Workspace/PROJECT/LUMIweb/frontend/components/checkout/checkout-form.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/find\(\(d\) =>/g, 'find((d: any) =>');
content = content.replace(/find\(a =>/g, 'find((a: any) =>');

fs.writeFileSync(path, content, 'utf8');
