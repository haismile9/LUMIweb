import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // 1. Set Global Prefix First
  app.setGlobalPrefix('api');

  // 2. Enable Cookie Parser
  app.use(cookieParser());
  
  // 3. Enable Global Validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // 4. Configure Swagger (Should match prefix if you want /api/docs)
  const config = new DocumentBuilder()
    .setTitle('LUMI Web API')
    .setDescription('Tài liệu API cho hệ thống E-commerce LUMI Web')
    .setVersion('1.0')
    .addTag('auth', 'Các API liên quan đến xác thực người dùng')
    .addTag('products', 'Quản lý sản phẩm')
    .addTag('categories', 'Quản lý danh mục')
    .addTag('collections', 'Quản lý bộ sưu tập')
    .addTag('stats', 'Thống kê dashboard')
    .addBearerAuth()
    .build();
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  // 5. Enable CORS
  app.enableCors({
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      process.env.ADMIN_URL || 'http://localhost:3001',
      'https://lumieyewear.vn',
      'https://www.lumieyewear.vn',
      'https://admin.lumieyewear.vn',
      'https://cdn.lumieyewear.vn',
      'http://localhost:3000',
      'http://localhost:3001', // Admin Panel
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
    ],
    credentials: true,
  });

  const port = process.env.PORT || 5002;
  const logger = new Logger('Bootstrap');
  
  await app.listen(port, '0.0.0.0');
  logger.log(`🚀 Server running on http://localhost:${port}/api`);
  logger.log(`📚 Swagger docs  → http://localhost:${port}/api/docs`);
}
bootstrap();
