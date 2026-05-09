import swaggerUi from 'swagger-ui-express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the generated JSON file
const swaggerFilePath = path.join(__dirname, '../../swagger-output.json');
let swaggerSpec = {};

try {
  const fileContent = fs.readFileSync(swaggerFilePath, 'utf8');
  swaggerSpec = JSON.parse(fileContent);
} catch (error) {
  console.warn('⚠️ Cannot read swagger-output.json. Run "node swagger-autogen.js" to generate it.');
}

export const setupSwagger = (app) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "LUMIweb API Docs"
  }));
  console.log('✅ Swagger Docs available at http://localhost:5002/api-docs');
};

