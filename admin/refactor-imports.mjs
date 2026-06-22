import fs from 'fs';
import path from 'path';

const SRC_DIR = 'd:/Workspace/PROJECT/LUMIweb/admin/src';

const apiMap = {
  authAPI: '@/features/auth/services/authApi',
  categoriesAPI: '@/features/categories/services/categoriesApi',
  pagesAPI: '@/features/cms/services/pagesApi',
  collectionsAPI: '@/features/collections/services/collectionsApi',
  couponsAPI: '@/features/coupons/services/couponsApi',
  statsAPI: '@/features/dashboard/services/statsApi',
  ordersAPI: '@/features/orders/services/ordersApi',
  productsAPI: '@/features/products/services/productsApi',
  reviewsAPI: '@/features/reviews/services/reviewsApi',
  settingsAPI: '@/features/settings/services/settingsApi',
  shippingMethodsAPI: '@/features/shipping/services/shippingApi',
  usersAPI: '@/features/users/services/usersApi',
  storageAPI: '@/features/storage/services/storageApi',
  getImageUrl: '@/lib/axios',
  IMAGE_BASE_URL: '@/lib/axios',
  refreshAccessToken: '@/lib/axios',
};

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx')) {
      let content = fs.readFileSync(fullPath, 'utf-8');
      
      const importRegex = /import\s+\{([^}]+)\}\s+from\s+['"]@\/lib\/api['"];?/g;
      
      if (importRegex.test(content)) {
        content = content.replace(importRegex, (match, importsStr) => {
          const imports = importsStr.split(',').map(i => i.trim()).filter(Boolean);
          const newImports = imports.map(imp => {
            const source = apiMap[imp] || '@/lib/axios';
            return `import { ${imp} } from '${source}';`;
          });
          return newImports.join('\n');
        });
        
        fs.writeFileSync(fullPath, content, 'utf-8');
        console.log(`Updated: ${fullPath}`);
      }
    }
  }
}

processDirectory(SRC_DIR);
console.log('Done!');
