import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import authRoute from './routes/authRouters.js';
import adminAuthRoute from './routes/admin/authRouters.js';
import productsRoute from './routes/productsRouters.js';
import categoriesRoute from './routes/categoriesRouters.js';
import collectionsRoute from './routes/collectionsRouters.js';
import cartRoute from './routes/cartRouters.js';
import ordersRoute from './routes/ordersRouters.js';
import reviewsRoute from './routes/reviewsRouters.js';
import wishlistRoute from './routes/wishlistRouters.js';
import addressesRoute from './routes/addressesRouters.js';
import pagesRoute from './routes/pagesRouters.js';
import settingsRoute from './routes/settingsRouters.js';
import couponsRoute from './routes/couponsRouters.js';
import shippingRoute from './routes/shippingRouters.js';
import paymentsRoute from './routes/paymentsRouters.js';
import adminCategoriesRoute from './routes/admin/categoriesRouters.js';
import adminCollectionsRoute from './routes/admin/collectionsRouters.js';
import adminCouponsRoute from './routes/admin/couponsRouters.js';
import adminOrdersRoute from './routes/admin/ordersRouters.js';
import adminPagesRoute from './routes/admin/pagesRouters.js';
import adminProductsRoute from './routes/admin/productsRouters.js';
import adminReviewsRoute from './routes/admin/reviewsRouters.js';
import adminSettingsRoute from './routes/admin/settingsRouters.js';
import adminShippingRoute from './routes/admin/shippingRouters.js';
import adminStatsRoute from './routes/admin/statsRouters.js';
import adminUsersRoute from './routes/admin/usersRouters.js';
import { connectDB, disconnectDB } from './config/db.js';
import { connectRedis } from './config/redis.js';
import { validateEnv } from './config/envValidator.js';
import { setupSwagger } from './config/swagger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables FIRST
dotenv.config();

// Validate environment configuration (fail fast)
validateEnv();

const app = express();
const PORT = process.env.PORT || 5002;



// Middleware - Parse origins from .env or use defaults
const allowedOrigins = process.env.CORS_ORIGIN 
    ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
    : [
        'http://localhost:3000',  // Frontend (Next.js)
        'http://localhost:3001',  // Admin (React SPA)
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001',
        'http://localhost:5002',  // Swagger UI
        'http://127.0.0.1:5002',  // Swagger UI
    ];

app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps, Postman, curl)
        if (!origin) return callback(null, true);
        
        if (allowedOrigins.indexOf(origin) === -1) {
            const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// Serve static files (uploaded images)
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// Routes
app.use('/api/users', adminUsersRoute);
app.use('/api/auth', authRoute);
app.use('/api/auth/admin', adminAuthRoute);
app.use('/api/products', productsRoute);
app.use('/api/products', adminProductsRoute);
app.use('/api/categories', categoriesRoute);
app.use('/api/categories', adminCategoriesRoute);
app.use('/api/collections', collectionsRoute);
app.use('/api/collections', adminCollectionsRoute);
app.use('/api/cart', cartRoute);
app.use('/api/orders', ordersRoute);
app.use('/api/orders', adminOrdersRoute);
app.use('/api/reviews', reviewsRoute);
app.use('/api/reviews', adminReviewsRoute);
app.use('/api/wishlist', wishlistRoute);
app.use('/api/addresses', addressesRoute);
app.use('/api/pages', pagesRoute);
app.use('/api/pages', adminPagesRoute);
app.use('/api/settings', settingsRoute);
app.use('/api/settings', adminSettingsRoute);
app.use('/api/coupons', couponsRoute);
app.use('/api/coupons', adminCouponsRoute);
app.use('/api/shipping-methods', shippingRoute);
app.use('/api/shipping-methods', adminShippingRoute);
app.use('/api/payments', paymentsRoute);
app.use('/api/stats', adminStatsRoute);

// Set up Swagger API Documentation
setupSwagger(app);

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({ 
        status: 'OK', 
        message: 'Server đang chạy' 
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ 
        message: 'Route không tồn tại' 
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ 
        message: 'Lỗi máy chủ nội bộ',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Kết nối DB, Redis và start server
const startServer = async () => {
    try {
        await connectDB();
        
        // Kết nối Redis cho Admin sessions
        try {
            await connectRedis();
        } catch (redisError) {
            console.warn('⚠️ Redis không khả dụng. Admin sessions sẽ không hoạt động.');
            console.warn('   Chạy Redis hoặc dùng Docker: docker run -d -p 6379:6379 redis');
        }
        
        app.listen(PORT, () => {
            console.log(`🚀 Server đang chạy tại http://localhost:${PORT}`);
            console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
        });
    } catch (error) {
        console.error('❌ Không thể khởi động server:', error);
        process.exit(1);
    }
};

startServer();

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n⏳ Đang tắt server...');
    await disconnectDB();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n⏳ Đang tắt server...');
    await disconnectDB();
    process.exit(0);
});



