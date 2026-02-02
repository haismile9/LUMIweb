# Redis Integration Plan - LUMIweb Backend

**Ngày tạo:** 20/01/2026  
**Mục tiêu:** Tối ưu hiệu suất API 60-80%, giảm tải database 70-85%

---

## 📋 Tổng Quan

### Hiện Trạng
- **Redis đã được cài đặt** (v5.10.0) nhưng **CHƯA SỬ DỤNG**
- Redis client được khởi tạo trong `config/db.js` nhưng không có implementation nào
- **Không có caching layer** - mọi request đều query trực tiếp database
- Session storage đang dùng PostgreSQL (rất kém hiệu quả)
- Nhiều N+1 query problems (categories, collections)

### Kết Quả Mong Đợi
- ⚡ **60-80% faster** API response times
- 📉 **70-85% giảm** database load
- 🚀 **5-10x nhiều hơn** concurrent users với cùng infrastructure
- 🔒 **Tăng security** với rate limiting
- 💰 **Tiết kiệm chi phí** database resources

---

## 🎯 Các Tính Năng Nên Sử Dụng Redis

### 1️⃣ **Session Storage** (CRITICAL - Ưu tiên cao nhất)

#### Vấn Đề Hiện Tại
```javascript
// middlewares/auth.js - Line 24-40
const session = await prisma.session.findUnique({
  where: { token },
  include: { user: true }
});
```
- ❌ Query PostgreSQL trên **MỌI authenticated request** (~50% tất cả requests)
- ❌ Không có auto-expiration mechanism
- ❌ 50-100ms latency mỗi request

#### Giải Pháp Redis
```javascript
// Cache pattern:
session:{token} → {
  userId: "xxx",
  email: "user@example.com", 
  role: "customer",
  userAgent: "...",
  expiresAt: timestamp
}
```

**Benefits:**
- ✅ **10-50x nhanh hơn** (1-5ms vs 50-100ms)
- ✅ Auto-expiration với TTL (7 days)
- ✅ O(1) lookup performance
- ✅ Giảm 50-80% database queries

**Files cần sửa:**
- `src/middlewares/auth.js` (lines 14-50)
- `src/controllers/authControllers.js` (lines 103-264)

**Implementation:**
```javascript
// Login - Store session
await redisClient.setEx(
  `session:${token}`,
  7 * 24 * 60 * 60, // 7 days TTL
  JSON.stringify({ userId, email, role, userAgent, ipAddress })
);

// Auth middleware - Get session
const sessionData = await redisClient.get(`session:${token}`);
if (!sessionData) throw new Error('Invalid session');

// Logout - Delete session  
await redisClient.del(`session:${token}`);
```

---

### 2️⃣ **Category Tree Caching** (CRITICAL)

#### Vấn Đề Hiện Tại
```javascript
// controllers/categoriesControllers.js - Lines 18-74
// N+1 problem: Loops through categories to count products
for (const category of categories) {
  const productCount = await prisma.product.count({
    where: { categoryId: category.id }
  });
}
```
- ❌ **N+1 query problem** (1 query categories + N queries product counts)
- ❌ Recursive breadcrumb building (multiple queries)
- ❌ 100-500ms per request
- ❌ Được gọi trên **mọi page load** (navigation menu)

#### Giải Pháp Redis
```javascript
// Cache keys:
categories:tree          // Full tree with product counts, TTL: 6 hours
category:slug:{slug}     // Individual category, TTL: 1 hour
category:{id}:breadcrumb // Breadcrumb path, TTL: 6 hours
```

**Benefits:**
- ✅ **50-100x nhanh hơn** (1-10ms vs 100-500ms)
- ✅ 99% cache hit ratio (categories ít thay đổi)
- ✅ Giải quyết N+1 problem
- ✅ Có thể cache gần như vô thời hạn

**Cache Invalidation:**
```javascript
// On category create/update/delete
await redisClient.del('categories:tree');
await redisClient.del(`category:slug:${slug}`);
await redisClient.del(`category:${id}:breadcrumb`);
```

---

### 3️⃣ **Product Catalog Caching** (HIGH)

#### Endpoints Cần Cache

**A. Product Detail (Most Critical)**
```javascript
// controllers/productsControllers.js - Lines 160-268
// GET /api/products/:handle
```
- ❌ Very heavy query với multiple includes (category, images, variants, options, reviews)
- ❌ Calculates average rating
- ❌ Được gọi trên **mọi product page view**

**Cache Pattern:**
```javascript
product:handle:{handle}  // TTL: 1 hour
product:id:{productId}   // TTL: 1 hour
```

**B. Featured Products (Homepage)**
```javascript
// controllers/productsControllers.js - Lines 318-371
// GET /api/products/featured
```
- ❌ High-traffic endpoint (homepage)
- ❌ Same data cho all users

**Cache Pattern:**
```javascript
products:featured  // TTL: 15 minutes
```

**C. Product Listings**
```javascript
// controllers/productsControllers.js - Lines 17-157
// GET /api/products?page=1&categoryId=...
```

**Cache Pattern:**
```javascript
products:list:{filters_hash}:page:{n}  // TTL: 30 minutes
products:category:{slug}:page:{n}      // TTL: 30 minutes
```

**D. Search Results**
```javascript
// controllers/productsControllers.js - Lines 751-821
// GET /api/products/search?q=...
```

**Cache Pattern:**
```javascript
products:search:{query}:page:{n}  // TTL: 5 minutes
```

**Benefits:**
- ✅ **20-50x faster** product pages (2-10ms vs 50-200ms)
- ✅ **30-50x faster** featured products (1-5ms vs 30-100ms)
- ✅ 80-90% cache hit ratio
- ✅ Giảm load đáng kể trên database

**Cache Invalidation:**
```javascript
// On product update
await redisClient.del(`product:handle:${handle}`);
await redisClient.del(`product:id:${productId}`);
await redisClient.del('products:featured'); // If featured status changed

// On any product change (create/update/delete)
// Clear listing caches (pattern-based)
const keys = await redisClient.keys('products:list:*');
await redisClient.del(keys);
```

---

### 4️⃣ **Settings Caching** (HIGH - Easy Win)

#### Vấn Đề Hiện Tại
```javascript
// controllers/settingsControllers.js - Lines 3-45
// GET /api/settings
const settings = await prisma.setting.findMany();
```
- ❌ Được access **nhiều lần** across application
- ❌ Settings thay đổi **rất hiếm**
- ✅ Perfect candidate cho caching

#### Giải Pháp Redis
```javascript
// Cache key:
settings:all  // TTL: Infinite (manual invalidation only)
```

**Implementation:**
```javascript
// Get settings (with cache)
const cached = await redisClient.get('settings:all');
if (cached) return JSON.parse(cached);

const settings = await prisma.setting.findMany();
const parsed = parseSettings(settings);

// Cache indefinitely
await redisClient.set('settings:all', JSON.stringify(parsed));
return parsed;

// Update settings (invalidate cache)
await prisma.setting.update(/* ... */);
await redisClient.del('settings:all');
```

**Benefits:**
- ✅ Instant response (< 1ms)
- ✅ Zero database queries cho subsequent requests
- ✅ Easy implementation

---

### 5️⃣ **Collections Caching** (HIGH)

#### Vấn Đề Hiện Tại
```javascript
// controllers/collectionsControllers.js - Lines 3-48
// N+1 problem: Loops to count products per collection
for (const collection of collections) {
  const productCount = await prisma.collectionProduct.count({
    where: { collectionId: collection.id }
  });
}
```

#### Giải Pháp Redis
```javascript
// Cache keys:
collections:all                      // All collections, TTL: 30 min
collection:handle:{handle}           // Individual collection, TTL: 30 min
collection:{handle}:products:page:{n} // Products in collection, TTL: 30 min
```

**Benefits:**
- ✅ Giải quyết N+1 problem
- ✅ Collections ít thay đổi (curated content)
- ✅ 90%+ cache hit ratio

---

### 6️⃣ **Rate Limiting** (HIGH - Security)

#### Endpoints Cần Bảo Vệ

**A. Login Protection (Brute Force)**
```javascript
// Rate limit key:
ratelimit:login:{ip}  // TTL: 15 minutes, Max: 5 attempts
```

**B. Registration Protection (Spam)**
```javascript
ratelimit:register:{ip}  // TTL: 1 hour, Max: 3 registrations
```

**C. Password Reset Protection**
```javascript
ratelimit:reset:{email}  // TTL: 1 hour, Max: 3 attempts
```

**D. API General Rate Limit**
```javascript
ratelimit:api:{userId}   // TTL: 1 minute, Max: 60 requests
ratelimit:api:ip:{ip}    // TTL: 1 minute, Max: 100 requests (for guests)
```

**Implementation:**
```javascript
// Rate limiter middleware
async function rateLimiter(req, res, next) {
  const key = `ratelimit:${endpoint}:${identifier}`;
  const current = await redisClient.incr(key);
  
  if (current === 1) {
    await redisClient.expire(key, ttl);
  }
  
  if (current > limit) {
    return res.status(429).json({ 
      error: 'Too many requests. Please try again later.' 
    });
  }
  
  res.setHeader('X-RateLimit-Limit', limit);
  res.setHeader('X-RateLimit-Remaining', limit - current);
  next();
}
```

**Benefits:**
- ✅ Chống brute force attacks
- ✅ Prevent spam registrations
- ✅ Protect API resources
- ✅ Better user experience (fair usage)

---

### 7️⃣ **Guest Cart Storage** (HIGH)

#### Vấn Đề Hiện Tại
```javascript
// controllers/cartControllers.js - Lines 42-145
// Guest carts stored in PostgreSQL using sessionId
const cart = await prisma.cart.findFirst({
  where: { sessionId }
});
```
- ❌ Guest carts không cần SQL features (relations, transactions)
- ❌ Expiration requires manual cleanup
- ❌ Database pollution với temporary data

#### Giải Pháp Redis (Hybrid Approach)
```javascript
// Guest cart (Redis):
cart:session:{sessionId} → {
  items: [
    { productId, variantId, quantity, price, addedAt },
    ...
  ],
  updatedAt: timestamp
}
// TTL: 7 days

// User cart (PostgreSQL):
// Keep in database for persistence
```

**Implementation Flow:**
```javascript
// 1. Guest adds to cart → Store in Redis
await redisClient.setEx(
  `cart:session:${sessionId}`,
  7 * 24 * 60 * 60,
  JSON.stringify(cartData)
);

// 2. User logs in → Merge Redis cart to PostgreSQL
const guestCart = await redisClient.get(`cart:session:${sessionId}`);
if (guestCart) {
  // Merge with user's database cart
  await mergeCartToDatabase(userId, JSON.parse(guestCart));
  await redisClient.del(`cart:session:${sessionId}`);
}

// 3. User cart → Always use PostgreSQL
```

**Benefits:**
- ✅ Faster cart operations cho guests
- ✅ Auto-expiration (no manual cleanup)
- ✅ Reduce database writes
- ✅ User carts vẫn persistent trong DB

---

### 8️⃣ **Review Aggregations Caching** (MEDIUM)

#### Vấn Đề Hiện Tại
```javascript
// controllers/reviewsControllers.js - Lines 89-212
// Heavy aggregation queries
const [reviews, totalReviews, ratingStats, avgRating] = await Promise.all([
  prisma.review.findMany(/* complex query */),
  prisma.review.count(),
  prisma.review.groupBy({ by: ['rating'] }), // Expensive!
  prisma.review.aggregate({ _avg: { rating: true } })
]);
```

#### Giải Pháp Redis
```javascript
// Cache keys:
reviews:product:{id}:page:{n}      // TTL: 1 hour
reviews:stats:product:{id}         // TTL: 1 hour
// Stats object: { average, distribution, total }
```

**Benefits:**
- ✅ Aggregation queries rất expensive
- ✅ Reviews không thay đổi frequently (sau approval)
- ✅ Có thể cache lâu dài

---

### 9️⃣ **Temporary Token Storage** (MEDIUM)

#### A. Password Reset Tokens
**Current:**
```javascript
// Stored in users table: resetToken, resetTokenExpiry
```

**Redis Solution:**
```javascript
password_reset:{token} → userId  // TTL: 1 hour
```

**Benefits:**
- ✅ Auto-expiration (no manual cleanup)
- ✅ No user table pollution
- ✅ Faster lookup

#### B. Email Verification Tokens
```javascript
email_verify:{token} → userId  // TTL: 24 hours
```

#### C. One-Time Passwords (OTP)
```javascript
otp:{userId} → code  // TTL: 5 minutes
```

---

### 🔟 **Order Tracking Cache** (LOW)

```javascript
// Cache recently accessed orders
order:tracking:{orderNumber}  // TTL: 30 minutes
```

Chỉ cache cho public tracking endpoint (không auth required).

---

### 1️⃣1️⃣ **Real-time Features với Pub/Sub** (LOW - Future)

#### Inventory Updates
```javascript
// Publisher (on inventory change)
await redisClient.publish('inventory:update', JSON.stringify({
  productId,
  variantId,
  newQuantity
}));

// Subscriber (Admin dashboard, product pages)
subscriber.subscribe('inventory:update', (message) => {
  const data = JSON.parse(message);
  // Update UI in real-time
});
```

#### Order Status Updates
```javascript
await redisClient.publish(`order:${orderId}`, JSON.stringify({
  status: 'shipped',
  trackingNumber: 'ABC123'
}));
```

---

## 📅 Implementation Roadmap

### **Phase 1: Fundamentals (Week 1)** - CRITICAL

#### Priority 1A: Session Storage Migration
**Files to modify:**
- `src/middlewares/auth.js`
- `src/controllers/authControllers.js`

**Tasks:**
1. Create Redis session service (`src/services/sessionService.js`)
2. Update login to store in Redis
3. Update auth middleware to read from Redis
4. Update logout to delete from Redis
5. Keep database sessions table (optional backup/audit log)

**Testing:**
- Test login/logout flow
- Test token expiration
- Test concurrent sessions
- Load test (1000+ concurrent users)

#### Priority 1B: Rate Limiting
**Files to create:**
- `src/middlewares/rateLimiter.js`

**Endpoints to protect:**
- POST `/api/auth/login` (5 attempts/15min per IP)
- POST `/api/auth/register` (3 registrations/hour per IP)
- POST `/api/auth/forgot-password` (3 attempts/hour per email)
- POST `/api/reviews` (5 reviews/hour per user)

**Testing:**
- Test rate limit triggers
- Test reset after TTL
- Test different IPs/users

#### Priority 1C: Settings Caching
**Files to modify:**
- `src/controllers/settingsControllers.js`

**Tasks:**
1. Wrap getAllSettings with cache check
2. Invalidate on update/create/delete
3. Warm cache on server startup

---

### **Phase 2: High Impact (Week 2)**

#### Priority 2A: Category Tree Caching
**Files to modify:**
- `src/controllers/categoriesControllers.js`

**Tasks:**
1. Cache `getAllCategories` result
2. Cache breadcrumbs
3. Invalidate on category changes
4. Handle cache warming

**Testing:**
- Test cache hit/miss
- Test invalidation on update
- Test performance improvement

#### Priority 2B: Featured Products Caching
**Files to modify:**
- `src/controllers/productsControllers.js`

**Tasks:**
1. Cache `getFeaturedProducts` (TTL: 15 min)
2. Invalidate when featured status changes
3. Add cache warming on server start

#### Priority 2C: Product Detail Caching
**Files to modify:**
- `src/controllers/productsControllers.js`

**Tasks:**
1. Cache `getProductByHandle` (TTL: 1 hour)
2. Cache `getProductById` (TTL: 1 hour)
3. Invalidate on product update
4. Handle cache stampede (locking)

#### Priority 2D: Guest Cart Storage
**Files to modify:**
- `src/controllers/cartControllers.js`

**Tasks:**
1. Create cart service with Redis for guests
2. Implement merge logic on login
3. Keep user carts in PostgreSQL
4. Auto-expire guest carts (7 days)

---

### **Phase 3: Performance Optimization (Week 3)**

#### Priority 3A: Product Listing Caching
**Tasks:**
1. Generate cache keys from filters
2. Implement cache-aside pattern
3. Pattern-based invalidation
4. Monitor cache hit ratio

#### Priority 3B: Collections Caching
**Tasks:**
1. Cache `getAllCollections`
2. Cache collection products
3. Invalidate on collection updates

#### Priority 3C: Review Aggregation Caching
**Tasks:**
1. Cache review stats per product
2. Cache review lists with pagination
3. Invalidate on new review approval

#### Priority 3D: Search Results Caching
**Tasks:**
1. Cache search results (TTL: 5 min)
2. Normalize queries (lowercase, trim)
3. Limit cache keys (popular searches only)

---

### **Phase 4: Advanced Features (Week 4)**

#### Priority 4A: Temporary Token Storage
**Tasks:**
1. Migrate password reset tokens to Redis
2. Migrate email verification to Redis
3. Implement OTP system (optional)

#### Priority 4B: Analytics & Monitoring
**Tasks:**
1. Track cache hit/miss rates
2. Monitor popular products (sorted sets)
3. Recent orders list (for admin)
4. Set up Redis alerts

#### Priority 4C: Real-time Features (Optional)
**Tasks:**
1. Inventory update notifications
2. Order status notifications
3. Admin dashboard live updates

---

## 🛠 Technical Implementation Details

### Cache Service Architecture

**File: `src/services/cacheService.js`**
```javascript
const redisClient = require('../config/db').redisClient;

class CacheService {
  /**
   * Get cached data
   */
  async get(key) {
    try {
      const data = await redisClient.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null; // Fail gracefully
    }
  }

  /**
   * Set cache with TTL
   */
  async set(key, value, ttl = 3600) {
    try {
      await redisClient.setEx(key, ttl, JSON.stringify(value));
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  /**
   * Delete cache key(s)
   */
  async del(keyOrKeys) {
    try {
      await redisClient.del(keyOrKeys);
    } catch (error) {
      console.error('Cache delete error:', error);
    }
  }

  /**
   * Pattern-based deletion
   */
  async delPattern(pattern) {
    try {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
      return keys.length;
    } catch (error) {
      console.error('Cache pattern delete error:', error);
      return 0;
    }
  }

  /**
   * Cache-aside wrapper
   */
  async wrap(key, ttl, fetchFunction) {
    // Try cache first
    const cached = await this.get(key);
    if (cached !== null) return cached;

    // Cache miss - fetch from source
    const data = await fetchFunction();
    
    // Store in cache
    await this.set(key, data, ttl);
    
    return data;
  }
}

module.exports = new CacheService();
```

---

### Cache-Aside Pattern Implementation

**Example: Product Detail Caching**
```javascript
// controllers/productsControllers.js
const cacheService = require('../services/cacheService');

const getProductByHandle = async (req, res) => {
  const { handle } = req.params;
  const cacheKey = `product:handle:${handle}`;
  const TTL = 60 * 60; // 1 hour

  try {
    // Try cache first
    const product = await cacheService.wrap(cacheKey, TTL, async () => {
      // Cache miss - query database
      return await prisma.product.findUnique({
        where: { handle },
        include: {
          category: true,
          images: true,
          variants: { include: { images: true } },
          options: { include: { values: true } },
          reviews: { where: { approved: true } }
        }
      });
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// On product update - invalidate cache
const updateProduct = async (req, res) => {
  const { id } = req.params;
  
  // Update database
  const product = await prisma.product.update({
    where: { id },
    data: req.body
  });

  // Invalidate caches
  await cacheService.del(`product:handle:${product.handle}`);
  await cacheService.del(`product:id:${product.id}`);
  await cacheService.delPattern('products:list:*'); // Clear all listing caches
  
  if (req.body.isFeatured !== undefined) {
    await cacheService.del('products:featured');
  }

  res.json(product);
};
```

---

### Session Storage Implementation

**File: `src/services/sessionService.js`**
```javascript
const { redisClient } = require('../config/db');
const prisma = require('../config/db').prisma;

const SESSION_TTL = 7 * 24 * 60 * 60; // 7 days

class SessionService {
  /**
   * Create session in Redis
   */
  async create(token, sessionData) {
    const key = `session:${token}`;
    await redisClient.setEx(key, SESSION_TTL, JSON.stringify(sessionData));
    
    // Optional: Also store in DB for audit/backup
    await prisma.session.create({
      data: {
        token,
        userId: sessionData.userId,
        expiresAt: new Date(Date.now() + SESSION_TTL * 1000),
        userAgent: sessionData.userAgent,
        ipAddress: sessionData.ipAddress
      }
    });
  }

  /**
   * Get session from Redis
   */
  async get(token) {
    const key = `session:${token}`;
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  }

  /**
   * Delete session
   */
  async delete(token) {
    const key = `session:${token}`;
    await redisClient.del(key);
    
    // Optional: Also delete from DB
    await prisma.session.delete({
      where: { token }
    }).catch(() => {}); // Ignore if not found
  }

  /**
   * Extend session TTL
   */
  async extend(token) {
    const key = `session:${token}`;
    await redisClient.expire(key, SESSION_TTL);
  }

  /**
   * Delete all user sessions
   */
  async deleteAllForUser(userId) {
    // This requires maintaining a user:sessions set
    const sessionsKey = `user:${userId}:sessions`;
    const tokens = await redisClient.sMembers(sessionsKey);
    
    for (const token of tokens) {
      await this.delete(token);
    }
    
    await redisClient.del(sessionsKey);
  }
}

module.exports = new SessionService();
```

**Update Auth Middleware:**
```javascript
// middlewares/auth.js
const sessionService = require('../services/sessionService');

const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get session from Redis
    const session = await sessionService.get(token);
    
    if (!session) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    // Check if session expired
    if (new Date(session.expiresAt) < new Date()) {
      await sessionService.delete(token);
      return res.status(401).json({ error: 'Session expired' });
    }

    // Get fresh user data from database
    const user = await prisma.user.findUnique({
      where: { id: session.userId }
    });

    if (!user || user.status !== 'active') {
      await sessionService.delete(token);
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    req.user = user;
    req.token = token;
    
    // Optional: Extend session on activity
    await sessionService.extend(token);
    
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
};
```

---

### Rate Limiting Implementation

**File: `src/middlewares/rateLimiter.js`**
```javascript
const { redisClient } = require('../config/db');

const rateLimitConfigs = {
  login: { limit: 5, window: 15 * 60, message: 'Too many login attempts' },
  register: { limit: 3, window: 60 * 60, message: 'Too many registration attempts' },
  resetPassword: { limit: 3, window: 60 * 60, message: 'Too many password reset requests' },
  api: { limit: 60, window: 60, message: 'Rate limit exceeded' },
  review: { limit: 5, window: 60 * 60, message: 'Too many review submissions' }
};

/**
 * Rate limiter factory
 */
function createRateLimiter(configName, getIdentifier) {
  return async (req, res, next) => {
    const config = rateLimitConfigs[configName];
    const identifier = getIdentifier(req);
    const key = `ratelimit:${configName}:${identifier}`;

    try {
      const current = await redisClient.incr(key);
      
      // Set expiry on first request
      if (current === 1) {
        await redisClient.expire(key, config.window);
      }

      // Get TTL for remaining time
      const ttl = await redisClient.ttl(key);

      // Set rate limit headers
      res.setHeader('X-RateLimit-Limit', config.limit);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, config.limit - current));
      res.setHeader('X-RateLimit-Reset', Date.now() + ttl * 1000);

      // Check if limit exceeded
      if (current > config.limit) {
        return res.status(429).json({
          error: config.message,
          retryAfter: ttl
        });
      }

      next();
    } catch (error) {
      console.error('Rate limiter error:', error);
      // Fail open (allow request) if Redis is down
      next();
    }
  };
}

// Export pre-configured limiters
module.exports = {
  loginLimiter: createRateLimiter('login', req => req.ip),
  registerLimiter: createRateLimiter('register', req => req.ip),
  resetPasswordLimiter: createRateLimiter('resetPassword', req => req.body.email),
  apiLimiter: createRateLimiter('api', req => req.user?.id || req.ip),
  reviewLimiter: createRateLimiter('review', req => req.user.id)
};
```

**Usage in Routes:**
```javascript
// routes/authRouters.js
const { loginLimiter, registerLimiter, resetPasswordLimiter } = require('../middlewares/rateLimiter');

router.post('/login', loginLimiter, login);
router.post('/register', registerLimiter, register);
router.post('/forgot-password', resetPasswordLimiter, forgotPassword);
```

---

## 📊 Cache Strategy Matrix

| Feature | Cache Key Pattern | TTL | Invalidation Strategy | Priority |
|---------|------------------|-----|----------------------|----------|
| **Sessions** | `session:{token}` | 7 days | Auto (TTL) + Manual (logout) | CRITICAL |
| **Settings** | `settings:all` | Infinite | Manual (on update) | HIGH |
| **Category Tree** | `categories:tree` | 6 hours | Manual (on category change) | CRITICAL |
| **Category Detail** | `category:slug:{slug}` | 1 hour | Manual (on change) | HIGH |
| **Product Detail** | `product:handle:{handle}` | 1 hour | Manual (on update) | HIGH |
| **Featured Products** | `products:featured` | 15 min | Manual (on featured change) | HIGH |
| **Product Listings** | `products:list:{hash}:page:{n}` | 30 min | Pattern delete (on any product change) | MEDIUM |
| **Collections** | `collections:all` | 30 min | Manual (on collection change) | HIGH |
| **Collection Products** | `collection:{handle}:products:page:{n}` | 30 min | Manual (on collection update) | MEDIUM |
| **Reviews Stats** | `reviews:stats:product:{id}` | 1 hour | Manual (on new review approval) | MEDIUM |
| **Search Results** | `products:search:{query}:page:{n}` | 5 min | Auto (TTL only) | LOW |
| **Guest Cart** | `cart:session:{sessionId}` | 7 days | Auto (TTL) + Manual (on login) | HIGH |
| **Order Tracking** | `order:tracking:{orderNumber}` | 30 min | Manual (on status update) | LOW |

---

## 🎯 Performance Metrics & Monitoring

### Key Metrics to Track

#### 1. Cache Performance
```javascript
// Add to cacheService.js
class CacheService {
  constructor() {
    this.stats = {
      hits: 0,
      misses: 0,
      errors: 0
    };
  }

  async get(key) {
    try {
      const data = await redisClient.get(key);
      if (data) {
        this.stats.hits++;
        return JSON.parse(data);
      } else {
        this.stats.misses++;
        return null;
      }
    } catch (error) {
      this.stats.errors++;
      console.error('Cache get error:', error);
      return null;
    }
  }

  getStats() {
    const total = this.stats.hits + this.stats.misses;
    return {
      ...this.stats,
      hitRate: total > 0 ? (this.stats.hits / total * 100).toFixed(2) + '%' : '0%'
    };
  }
}
```

#### 2. Redis Health Check Endpoint
```javascript
// Add to server.js or health router
app.get('/api/health/redis', async (req, res) => {
  try {
    const ping = await redisClient.ping();
    const info = await redisClient.info('stats');
    const cacheStats = cacheService.getStats();
    
    res.json({
      status: 'healthy',
      ping,
      cacheStats,
      redis: parseRedisInfo(info)
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});
```

#### 3. Admin Cache Management Endpoint
```javascript
// controllers/settingsControllers.js or new cacheControllers.js

// Clear all caches
const clearAllCaches = async (req, res) => {
  try {
    await redisClient.flushDb();
    res.json({ message: 'All caches cleared' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear caches' });
  }
};

// Clear specific cache pattern
const clearCachePattern = async (req, res) => {
  const { pattern } = req.body; // e.g., "products:*"
  
  try {
    const deleted = await cacheService.delPattern(pattern);
    res.json({ 
      message: `Cleared ${deleted} cache keys`,
      pattern 
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear cache pattern' });
  }
};

// Get cache statistics
const getCacheStats = async (req, res) => {
  try {
    const stats = cacheService.getStats();
    const redisInfo = await redisClient.info('memory');
    
    res.json({
      cacheStats: stats,
      redis: parseRedisInfo(redisInfo)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get cache stats' });
  }
};
```

#### 4. Expected Performance Improvements

**Before Redis (Current):**
```
Average API Response Times:
- Product detail: 150-300ms
- Product listing: 100-250ms
- Category tree: 200-500ms
- Featured products: 80-150ms
- Auth middleware: 50-100ms per request
- Settings: 20-50ms

Database Load:
- ~1000 queries/minute (moderate traffic)
- ~100 concurrent connections
```

**After Redis (Expected):**
```
Average API Response Times:
- Product detail: 5-15ms (cache hit), 150-300ms (cache miss)
- Product listing: 3-10ms (cache hit), 100-250ms (cache miss)
- Category tree: 2-8ms (cache hit), 200-500ms (cache miss)
- Featured products: 1-5ms (cache hit), 80-150ms (cache miss)
- Auth middleware: 2-5ms per request
- Settings: <1ms (cache hit)

Database Load:
- ~200-300 queries/minute (70-80% reduction)
- ~20-30 concurrent connections
- Can handle 5-10x more traffic

Cache Hit Rates (Expected):
- Categories: 99%
- Settings: 99%
- Featured products: 95%
- Product details: 80-90%
- Product listings: 70-80%
- Sessions: 100% (all in Redis)
```

---

## ⚠️ Important Considerations

### 1. Cache Invalidation Strategies

#### **Time-based (TTL)**
- ✅ Simple to implement
- ✅ No manual intervention needed
- ❌ May serve stale data
- **Use for:** Search results, listings, frequently changing data

#### **Event-based (Manual Invalidation)**
- ✅ Always fresh data
- ✅ Efficient cache usage
- ❌ Requires careful implementation
- **Use for:** Products, categories, settings

#### **Hybrid Approach (Recommended)**
- TTL as safety net (prevent infinite stale)
- Manual invalidation on updates (keep fresh)
- **Best balance** between freshness and performance

### 2. Cache Stampede Prevention

**Problem:** When cache expires, multiple requests query DB simultaneously.

**Solution: Lock Pattern**
```javascript
async wrap(key, ttl, fetchFunction) {
  // Try cache
  const cached = await this.get(key);
  if (cached !== null) return cached;

  // Try to acquire lock
  const lockKey = `lock:${key}`;
  const locked = await redisClient.set(lockKey, '1', {
    NX: true,
    EX: 10 // Lock expires in 10 seconds
  });

  if (locked) {
    // This request will fetch data
    try {
      const data = await fetchFunction();
      await this.set(key, data, ttl);
      await redisClient.del(lockKey);
      return data;
    } catch (error) {
      await redisClient.del(lockKey);
      throw error;
    }
  } else {
    // Another request is fetching, wait and retry
    await new Promise(resolve => setTimeout(resolve, 100));
    return await this.wrap(key, ttl, fetchFunction);
  }
}
```

### 3. Redis Memory Management

**Memory Limits:**
```bash
# redis.conf or Docker config
maxmemory 256mb
maxmemory-policy allkeys-lru  # Evict least recently used keys
```

**Monitoring:**
```javascript
// Check Redis memory usage
const info = await redisClient.info('memory');
const usedMemory = parseFloat(info.match(/used_memory_human:(.+)/)[1]);
```

**Key Naming Convention:**
- Use colons `:` as separator
- Format: `resource:identifier:property`
- Examples: `product:id:123`, `session:token:abc`, `cart:session:xyz`

### 4. Graceful Degradation

**Principle:** If Redis fails, API should still work (slower, but functional).

```javascript
async get(key) {
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Redis error:', error);
    // Return null (cache miss) instead of crashing
    return null;
  }
}
```

**Health Check:**
```javascript
// server.js
let redisHealthy = true;

redisClient.on('error', (err) => {
  console.error('Redis error:', err);
  redisHealthy = false;
});

redisClient.on('connect', () => {
  console.log('Redis connected');
  redisHealthy = true;
});
```

### 5. Testing Strategy

#### Unit Tests
```javascript
// __tests__/services/cacheService.test.js
describe('CacheService', () => {
  test('should cache and retrieve data', async () => {
    await cacheService.set('test:key', { foo: 'bar' }, 60);
    const data = await cacheService.get('test:key');
    expect(data).toEqual({ foo: 'bar' });
  });

  test('should return null on cache miss', async () => {
    const data = await cacheService.get('nonexistent:key');
    expect(data).toBeNull();
  });
});
```

#### Integration Tests
```javascript
// Test cache invalidation
test('should invalidate product cache on update', async () => {
  // Create product
  const product = await createProduct({ name: 'Test' });
  
  // Fetch (should cache)
  await request(app).get(`/api/products/${product.handle}`);
  
  // Update product
  await request(app)
    .patch(`/api/products/${product.id}`)
    .send({ name: 'Updated' });
  
  // Verify cache was invalidated
  const cached = await cacheService.get(`product:handle:${product.handle}`);
  expect(cached).toBeNull();
});
```

#### Load Testing
```bash
# Use artillery or k6
artillery quick --count 100 --num 10 http://localhost:5000/api/products/featured

# Monitor cache hit rate during load test
```

---

## 🚀 Deployment Checklist

### Before Deployment

- [ ] Redis server setup và configured
- [ ] Environment variables set (REDIS_URL)
- [ ] Backup strategy cho Redis (RDB/AOF)
- [ ] Monitoring setup (RedisInsight, Grafana, etc.)
- [ ] Test suite passed (unit + integration)
- [ ] Load testing completed
- [ ] Documentation updated

### Redis Configuration

**Development:**
```bash
# docker-compose.yml
services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    command: redis-server --appendonly yes

volumes:
  redis-data:
```

**Production:**
```bash
# redis.conf
maxmemory 512mb
maxmemory-policy allkeys-lru
appendonly yes
appendfsync everysec

# Security
requirepass your-strong-password
```

### Environment Variables

```bash
# .env
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=your-strong-password  # Production only
REDIS_TLS=true  # If using Redis Cloud
```

### Monitoring Setup

**Recommended Tools:**
- **RedisInsight** - GUI for Redis management
- **Grafana + Prometheus** - Metrics visualization
- **Redis Exporter** - Prometheus metrics
- **CloudWatch** (if on AWS) - Automated alerts

**Key Alerts:**
- Memory usage > 80%
- Connection errors > 10/min
- Cache hit rate < 70%
- Evicted keys > 100/min

---

## 📚 Additional Resources

### Documentation
- [Redis Best Practices](https://redis.io/docs/manual/patterns/)
- [Redis Caching Patterns](https://redis.io/docs/manual/patterns/caching/)
- [Node-Redis Client](https://github.com/redis/node-redis)

### Learning Resources
- [Redis University](https://university.redis.com/) - Free courses
- [Redis Crash Course](https://www.youtube.com/watch?v=jgpVdJB2sKQ)
- [Caching Strategies](https://aws.amazon.com/caching/best-practices/)

### Tools
- [RedisInsight](https://redis.io/insight/) - Visual management
- [redis-cli](https://redis.io/docs/manual/cli/) - Command line interface
- [Artillery](https://www.artillery.io/) - Load testing

---

## ✅ Success Criteria

### Phase 1 Complete When:
- [ ] All authenticated requests use Redis sessions
- [ ] Login endpoint has rate limiting
- [ ] Settings API uses Redis cache
- [ ] Response times improved by 40%+

### Phase 2 Complete When:
- [ ] Category tree loads < 10ms (cache hit)
- [ ] Product pages load < 15ms (cache hit)
- [ ] Guest carts stored in Redis
- [ ] Cache hit rate > 70% overall

### Phase 3 Complete When:
- [ ] All major endpoints cached
- [ ] Cache invalidation working correctly
- [ ] Response times improved by 60%+
- [ ] Database queries reduced by 70%+

### Phase 4 Complete When:
- [ ] All temporary tokens in Redis
- [ ] Real-time features implemented
- [ ] Monitoring dashboard active
- [ ] Cache hit rate > 85% overall

### Final Success Metrics:
- ✅ **Average response time: < 50ms** (cache hits)
- ✅ **Cache hit rate: > 85%**
- ✅ **Database load: -70% or more**
- ✅ **Concurrent users: 5-10x increase**
- ✅ **Zero cache-related bugs in production**

---

## 🔧 Maintenance & Operations

### Daily Tasks
- Monitor cache hit rates
- Check Redis memory usage
- Review error logs

### Weekly Tasks
- Analyze cache performance
- Optimize TTL values based on usage
- Review and update cache keys

### Monthly Tasks
- Performance benchmarking
- Review cache invalidation strategy
- Update documentation
- Team knowledge sharing

### Emergency Procedures

**Redis Down:**
1. Application continues (degraded performance)
2. All requests hit database
3. Fix Redis connection
4. Warm up critical caches

**High Memory Usage:**
1. Check for memory leaks (large cached objects)
2. Reduce TTL for less critical caches
3. Increase maxmemory limit
4. Review eviction policy

**Low Cache Hit Rate:**
1. Check TTL settings (too short?)
2. Review invalidation logic (too aggressive?)
3. Analyze access patterns
4. Adjust cache strategy

---

## 👥 Team Training

### Required Knowledge
1. Redis basics (data structures, TTL, keys)
2. Cache-aside pattern
3. Cache invalidation strategies
4. Debugging Redis issues
5. Performance monitoring

### Training Resources
- Internal documentation (this file)
- Redis University courses
- Hands-on workshops
- Code review sessions

### Best Practices
- Always handle Redis errors gracefully
- Never cache sensitive data (passwords, tokens) without encryption
- Use consistent key naming
- Document cache invalidation rules
- Monitor cache effectiveness
- Test cache invalidation logic

---

**Document Version:** 1.0  
**Last Updated:** January 20, 2026  
**Maintained By:** Development Team  
**Review Schedule:** Monthly
