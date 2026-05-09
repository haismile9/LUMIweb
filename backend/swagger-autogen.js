import swaggerAutogen from 'swagger-autogen';
import fs from 'fs';

const doc = {
  info: {
    title: 'LUMIweb E-commerce API',
    description: 'Tài liệu API đầy đủ cho dự án LUMIweb (Tạo tự động bằng swagger-autogen)',
    version: '1.0.0',
  },
  servers: [
    {
      url: 'http://localhost:5002',
      description: 'Development server',
    },
    {
      url: 'https://api.lumiweb.com',
      description: 'Production server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const outputFile = './swagger-output.json';
// Pointing to server.js where all routes are mounted so it can discover all endpoints automatically
const routes = ['./src/server.js'];

// Run autogen
swaggerAutogen({ openapi: '3.0.0' })(outputFile, routes, doc).then(() => {
    console.log("Swagger docs successfully generated in swagger-output.json");
    
    // Post-processing to add tags based on URL paths
    try {
        const data = JSON.parse(fs.readFileSync(outputFile, 'utf8'));
        
        for (const path in data.paths) {
            for (const method in data.paths[path]) {
                const parts = path.split('/').filter(Boolean); // e.g. ['', 'api', 'products', '...'] -> ['api', 'products']
                if (parts.length >= 2) {
                    let mainResource = parts[1]; // 'products', 'auth', 'cart', etc.
                    let tag = mainResource.charAt(0).toUpperCase() + mainResource.slice(1); // 'Products', 'Auth'
                    
                    // Special handling to separate Admin APIs
                    // If it's something like /api/users (which is admin only)
                    if (mainResource === 'users' || mainResource === 'stats') {
                        tag = 'Admin ' + tag;
                    } 
                    // If the path contains 'admin'
                    else if (parts.includes('admin')) {
                        tag = 'Admin ' + tag;
                    }

                    data.paths[path][method].tags = [tag];
                }
            }
        }
        
        fs.writeFileSync(outputFile, JSON.stringify(data, null, 2));
        console.log("✅ Post-processing: Đã tự động phân loại API theo Tags!");
    } catch (err) {
        console.error("Lỗi khi phân loại Tags:", err);
    }
});
