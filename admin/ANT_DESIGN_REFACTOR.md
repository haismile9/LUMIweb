# Ant Design Refactored Components

## 📋 Tổng quan

Các components sau đã được refactor để sử dụng Ant Design thay thế cho shadcn/ui ở những phần shadcn chưa làm tốt:

### ✅ Components đã refactor

| Component gốc | Component mới (Ant Design) | Cải thiện |
|--------------|---------------------------|-----------|
| `ProductsList.tsx` | `ProductsListAnt.tsx` | ✅ Advanced Table với sorting, filtering<br>✅ Image preview<br>✅ Better pagination UI<br>✅ Dropdown actions menu |
| `CouponForm.tsx` | `CouponFormAnt.tsx` | ✅ DatePicker/RangePicker thay HTML5 input<br>✅ Form validation framework<br>✅ InputNumber với formatting<br>✅ Better UX |
| `ProductCreate.tsx` | `ProductCreateAnt.tsx` | ✅ Drag & drop image upload<br>✅ Image preview gallery<br>✅ Form validation<br>✅ Tag-based options management<br>✅ Code ngắn gọn hơn (từ 685 lines → ~500 lines) |
| `CategoriesList.tsx` | `CategoriesListAnt.tsx` | ✅ Tree component với drag & drop<br>✅ Hierarchical display<br>✅ Better badges & counters |

---

## 🎯 Cách sử dụng

### Option 1: Thay thế hoàn toàn (Khuyến nghị)

Update routes trong App.tsx để sử dụng components Ant Design:

```tsx
// Thay vì
import ProductsList from './pages/products/ProductsList';
// Dùng
import ProductsList from './pages/products/ProductsListAnt';

// Thay vì
import CouponForm from './pages/coupons/CouponForm';
// Dùng
import CouponForm from './pages/coupons/CouponFormAnt';

// Thay vì
import ProductCreate from './pages/products/ProductCreate';
// Dùng
import ProductCreate from './pages/products/ProductCreateAnt';

// Thay vì
import CategoriesList from './pages/categories/CategoriesList';
// Dùng
import CategoriesList from './pages/categories/CategoriesListAnt';
```

### Option 2: Giữ cả hai (Test A/B)

Tạo routes mới để so sánh:

```tsx
// Routes cũ giữ nguyên
<Route path="/products" element={<ProductsList />} />
<Route path="/products-antd" element={<ProductsListAnt />} />
```

---

## 📦 Dependencies đã cài

```json
{
  "antd": "^5.x",
  "@ant-design/icons": "^5.x",
  "dayjs": "^1.x"
}
```

---

## 🎨 Theme Configuration

Ant Design đã được config trong `main.tsx`:

```tsx
import { ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';

<ConfigProvider
  locale={viVN}
  theme={{
    token: {
      colorPrimary: '#2563eb', // Match với shadcn blue
      borderRadius: 6,
    },
  }}
>
  {/* App */}
</ConfigProvider>
```

---

## 🔥 Tính năng mới

### ProductsListAnt
- **Sorting**: Click vào column header để sort
- **Filtering**: Dùng filter dropdown cho Status
- **Image Preview**: Click vào ảnh để xem fullsize
- **Search**: Tìm kiếm real-time
- **Actions Menu**: Dropdown menu cho các actions
- **Pagination**: Hiển thị total count, better UX

### CouponFormAnt
- **Date Range Picker**: Chọn start & end date cùng lúc
- **Form Validation**: Real-time validation với error messages
- **Number Formatting**: Tự động format currency
- **Auto-complete**: Generate random coupon code
- **Vietnamese locale**: Dates hiển thị theo format Việt Nam

### ProductCreateAnt
- **Drag & Drop Upload**: Kéo thả ảnh vào box
- **Image Preview**: Preview trước khi upload
- **Multiple Images**: Upload nhiều ảnh cùng lúc
- **Tag Management**: Thêm/xóa option values như tags
- **Form Validation**: Validate required fields, number ranges
- **Better Variants UI**: Dễ quản lý variants hơn

### CategoriesListAnt
- **Tree View**: Hiển thị hierarchy rõ ràng
- **Drag & Drop**: Kéo thả để sắp xếp lại (cần API hỗ trợ)
- **Expand/Collapse**: Mở/đóng từng nhánh
- **Badges**: Hiển thị số sản phẩm, số danh mục con
- **Inline Actions**: Edit/Delete ngay trên tree

---

## ⚠️ Lưu ý

### Hybrid Approach
- **Giữ shadcn** cho: Button, Badge, Card, Alert (basic UI)
- **Dùng Ant** cho: Table, Form, DatePicker, Upload, Tree (complex UI)
- Hai thư viện hoạt động song song không conflict

### CSS
- Ant Design CSS được import trước trong `main.tsx`
- Tailwind vẫn hoạt động bình thường
- Có thể style Ant components bằng Tailwind classes

### Bundle Size
- Với tree-shaking, chỉ tăng ~150KB gzipped
- Trade-off reasonable cho features được thêm vào

---

## 🚀 Next Steps

1. **Test thoroughly**: Kiểm tra tất cả flows
2. **Update API**: Implement drag-drop API cho categories
3. **Customize theme**: Fine-tune colors, spacing để match brand
4. **Add more features**:
   - Bulk actions cho ProductsList
   - Export data to CSV/Excel
   - Advanced filters
   - Date range filters cho Orders

---

## 📝 Notes

- Components gốc vẫn được giữ lại, không bị xóa
- Có thể switch back bất cứ lúc nào
- Ant Design docs: https://ant.design/components/overview
- Ant Design có sẵn Dark mode (có thể enable sau)

---

## 🤝 Kết luận

**Khuyến nghị**: Sử dụng Ant Design cho các components đã refactor. Những cải thiện về UX và DX (Developer Experience) rất đáng giá.

Nếu gặp issue, có thể quay lại dùng shadcn components gốc bất cứ lúc nào.
