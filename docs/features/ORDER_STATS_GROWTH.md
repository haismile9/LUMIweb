# Order Statistics with Real Growth Calculation

## Overview

Hệ thống tính toán và hiển thị **% tăng trưởng thực** cho các chỉ số đơn hàng, so sánh tháng hiện tại với tháng trước.

---

## 🔧 Backend Implementation

### API: GET /api/orders/stats/summary

**Logic tính toán:**

1. **Current Month Stats:**
   - Tổng đơn hàng tháng này
   - Đơn hoàn thành tháng này
   - Doanh thu tháng này

2. **Last Month Stats:**
   - Tổng đơn hàng tháng trước
   - Đơn hoàn thành tháng trước
   - Doanh thu tháng trước

3. **Growth Calculation:**
```javascript
const calculateGrowth = (current, previous) => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
};
```

### Response Format

```json
{
  "total": 150,
  "pending": 25,
  "completed": 120,
  "revenue": "45000000",
  "growth": {
    "orders": 12,        // +12% so với tháng trước
    "completed": 15,     // +15% đơn hoàn thành
    "revenue": 18,       // +18% doanh thu
    "completionRate": 80 // 80% đơn được hoàn thành
  }
}
```

### Date Ranges

```javascript
const now = new Date();

// Tháng hiện tại: từ ngày 1 đến nay
const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

// Tháng trước: từ ngày 1 đến cuối tháng
const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
```

### Database Queries

**Current Month Orders:**
```javascript
const currentMonthOrders = await prisma.order.count({
  where: {
    createdAt: { gte: currentMonthStart }
  }
});
```

**Last Month Orders:**
```javascript
const lastMonthOrders = await prisma.order.count({
  where: {
    createdAt: {
      gte: lastMonthStart,
      lte: lastMonthEnd
    }
  }
});
```

**Revenue Aggregation:**
```javascript
const currentMonthRevenue = await prisma.order.aggregate({
  where: {
    status: 'DELIVERED',
    paymentStatus: 'PAID',
    createdAt: { gte: currentMonthStart }
  },
  _sum: {
    total: true
  }
});
```

---

## 🎨 Frontend Display

### Stats Cards

**1. Tổng đơn hàng** - Growth so với tháng trước
```tsx
<p className={`text-xs mt-1 flex items-center gap-1 ${
  stats.growth.orders >= 0 ? 'text-green-600' : 'text-red-600'
}`}>
  <TrendingUp className={`h-3 w-3 ${stats.growth.orders < 0 ? 'rotate-180' : ''}`} />
  {stats.growth.orders >= 0 ? '+' : ''}{stats.growth.orders}%
</p>
```

**2. Đã hoàn thành** - Completion Rate (% đơn được hoàn thành)
```tsx
<p className="text-xs text-green-600 mt-1 flex items-center gap-1">
  <CheckCircle className="h-3 w-3" />
  {stats.growth.completionRate}%
</p>
```

**3. Doanh thu** - Revenue Growth
```tsx
<p className={`text-xs mt-1 flex items-center gap-1 ${
  stats.growth.revenue >= 0 ? 'text-green-600' : 'text-red-600'
}`}>
  <TrendingUp className={`h-3 w-3 ${stats.growth.revenue < 0 ? 'rotate-180' : ''}`} />
  {stats.growth.revenue >= 0 ? '+' : ''}{stats.growth.revenue}%
</p>
```

### Visual Indicators

| Growth | Color | Icon |
|--------|-------|------|
| **Positive** (`>= 0`) | `text-green-600` | ↗ TrendingUp |
| **Negative** (`< 0`) | `text-red-600` | ↘ TrendingUp rotated 180° |
| **Completion Rate** | `text-green-600` | ✓ CheckCircle |

---

## 📊 Metrics Explained

### 1. Orders Growth
**So sánh:** Tháng này vs Tháng trước

```
Tháng trước: 100 đơn
Tháng này: 112 đơn
Growth: +12%
```

### 2. Completion Rate
**Công thức:** `(completed / total) * 100`

```
Total orders: 150
Completed: 120
Rate: 80%
```

Cho biết **hiệu suất giao hàng** - bao nhiêu % đơn được hoàn thành thành công.

### 3. Revenue Growth
**So sánh:** Doanh thu tháng này vs tháng trước

```
Tháng trước: 40,000,000 VNĐ
Tháng này: 47,200,000 VNĐ
Growth: +18%
```

---

## 🔍 Edge Cases

### Case 1: Tháng trước = 0
```javascript
// Nếu tháng trước không có đơn
if (previous === 0) return current > 0 ? 100 : 0;
```
- Previous: 0, Current: 10 → **+100%**
- Previous: 0, Current: 0 → **0%**

### Case 2: Negative Growth
```javascript
// Tháng trước: 100, Tháng này: 80
growth = ((80 - 100) / 100) * 100 = -20%
```
Hiển thị `-20%` với màu đỏ và icon xoay 180°.

### Case 3: First Month
Tháng đầu tiên trong hệ thống:
- Previous month = 0
- Growth sẽ là +100% nếu có đơn

---

## 🧪 Testing

### Test Case 1: Normal Growth
```
Last month: 50 orders, 40,000,000 VNĐ
This month: 60 orders, 48,000,000 VNĐ

Expected:
- Orders growth: +20%
- Revenue growth: +20%
```

### Test Case 2: Decline
```
Last month: 80 orders
This month: 60 orders

Expected:
- Orders growth: -25% (red color)
```

### Test Case 3: No Previous Data
```
Last month: 0 orders
This month: 10 orders

Expected:
- Orders growth: +100%
```

### Test Case 4: Completion Rate
```
Total: 100 orders
Completed: 85 orders

Expected:
- Completion rate: 85%
```

---

## 📝 Database Schema

Không cần thay đổi schema. Sử dụng field có sẵn:
- `Order.createdAt` - Filter by date range
- `Order.status` - Filter DELIVERED
- `Order.paymentStatus` - Filter PAID
- `Order.total` - Aggregate revenue

---

## 🚀 Benefits

### Trước (Mock Data):
```tsx
❌ Hardcoded: +12%
❌ Không phản ánh thực tế
❌ Không thay đổi theo thời gian
```

### Sau (Real Calculation):
```tsx
✅ Tính toán từ database
✅ So sánh tháng này vs tháng trước
✅ Tự động cập nhật mỗi tháng
✅ Màu sắc thay đổi theo tăng/giảm
✅ Completion rate cho thấy hiệu suất
```

---

## 🔮 Future Enhancements

1. **Custom Date Range**
   - So sánh tuần này vs tuần trước
   - So sánh quý này vs quý trước
   - Custom date picker

2. **Trend Charts**
   - Line chart hiển thị trend 6 tháng
   - Bar chart so sánh theo tháng

3. **More Metrics**
   - Average order value (AOV)
   - Customer acquisition
   - Top selling products

4. **Export Reports**
   - Download CSV
   - PDF reports
   - Email scheduled reports

---

## 📂 Files Changed

1. **Backend:** [ordersControllers.js](../../backend/src/controllers/ordersControllers.js#L9-L140)
   - Added date range filters
   - Calculate current month vs last month
   - Return growth object

2. **Frontend:** [OrdersList.tsx](../../admin/src/pages/orders/OrdersList.tsx#L27-L35)
   - Updated interface with growth type
   - Dynamic color based on positive/negative
   - Icon rotation for negative growth
   - Removed hardcoded percentages

---

## 🎯 Impact

- ✅ **Data-driven decisions** - Admin thấy rõ xu hướng tăng/giảm
- ✅ **Performance tracking** - Completion rate cho thấy chất lượng dịch vụ
- ✅ **Revenue insight** - Biết được doanh thu có tăng trưởng không
- ✅ **Accurate metrics** - Không còn mock data gây nhầm lẫn

---

**Implemented:** January 30, 2026
**Status:** ✅ Ready for production
