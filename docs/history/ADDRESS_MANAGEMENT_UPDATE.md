# Address Management Update - January 29, 2026

## ✨ Tính năng mới

### Chọn địa chỉ có sẵn hoặc nhập mới
- User đã đăng nhập có thể **chọn địa chỉ từ danh sách đã lưu** thay vì phải nhập lại
- UI hiển thị tất cả địa chỉ đã lưu với nút radio để chọn
- Tự động fill thông tin khi chọn địa chỉ có sẵn
- Option "Sử dụng địa chỉ mới" để nhập địa chỉ khác

### Checkbox "Lưu địa chỉ này"
- User có quyền quyết định có lưu địa chỉ mới vào danh sách hay không
- Mặc định: **Đã check** (khuyến khích lưu để tiện lần sau)
- Nếu uncheck: Tạo địa chỉ tạm chỉ dùng cho order hiện tại

### Địa chỉ tạm (Temporary Address)
- Địa chỉ có `userId = null`
- Không hiển thị trong danh sách địa chỉ của user
- Dùng cho:
  - Guest checkout
  - User không muốn lưu địa chỉ

## 🔧 Thay đổi Backend

### API: POST /api/orders

**Tham số mới:**
```typescript
{
  // Option 1: Sử dụng địa chỉ có sẵn
  shippingAddressId?: string;
  
  // Option 2: Nhập địa chỉ mới
  shippingAddress?: {
    firstName: string;
    lastName: string;
    address1: string;
    address2?: string;
    city: string;
    province?: string;
    country: string;
    phone?: string;
  };
  
  // Flag: Có lưu địa chỉ mới không (chỉ áp dụng khi có shippingAddress)
  saveShippingAddress?: boolean;
  
  // Tương tự cho billing address
  billingAddressId?: string;
  billingAddress?: {...};
  saveBillingAddress?: boolean;
}
```

**Logic xử lý:**
1. Nếu có `shippingAddressId` → Sử dụng địa chỉ có sẵn
2. Nếu có `shippingAddress`:
   - `saveShippingAddress = true` + `userId` → Lưu vào database
   - `saveShippingAddress = false` hoặc guest → Tạo địa chỉ tạm (`userId = null`)

**Console logs:**
```
✅ [createOrder] Using existing shipping address: cm123abc
✅ [createOrder] Created and saved new shipping address: cm456def
✅ [createOrder] Created temporary shipping address (not saved): cm789ghi
```

### File thay đổi
- `backend/src/controllers/ordersControllers.js`
  - Line 77-103: Updated request params
  - Line 243-338: New address handling logic

## 🎨 Thay đổi Frontend

### UI Components

**1. Danh sách địa chỉ (User đã login)**
```
┌─────────────────────────────────────┐
│ Chọn địa chỉ giao hàng              │
├─────────────────────────────────────┤
│ ○ Nguyễn Hải            [Mặc định]  │
│   607 Xô Viết Nghệ Tĩnh             │
│   Bình Thạnh, Hồ Chí Minh          │
│   0123456789            [Chỉnh sửa] │
├─────────────────────────────────────┤
│ ○ Sử dụng địa chỉ mới                │
│   Nhập địa chỉ giao hàng mới        │
└─────────────────────────────────────┘
```

**2. Form nhập địa chỉ mới**
```
┌─────────────────────────────────────┐
│ [Họ]          [Tên]                 │
│ [Địa chỉ chi tiết]                  │
│ [Tỉnh/TP]     [Quận/Huyện]          │
│ [Ghi chú]                           │
├─────────────────────────────────────┤
│ ☑ Lưu địa chỉ này để sử dụng cho    │
│   lần mua hàng sau                  │
└─────────────────────────────────────┘
```

**3. Loading states**
- "Đang tải địa chỉ đã lưu..." khi fetch addresses
- Disable form khi đang submit

**4. Info messages**
- Thông báo khi chưa có địa chỉ đã lưu
- Link đến `/account/addresses` để quản lý

### State Management

**New states:**
```typescript
const [selectedAddressId, setSelectedAddressId] = useState<string>('');
const [useNewAddress, setUseNewAddress] = useState(false);
const [saveShippingAddress, setSaveShippingAddress] = useState(true);
```

**Submit logic:**
```typescript
if (selectedAddressId && !useNewAddress) {
  orderData.shippingAddressId = selectedAddressId;
} else {
  orderData.shippingAddress = { ... };
  if (user) {
    orderData.saveShippingAddress = saveShippingAddress;
  }
}
```

### File thay đổi
- `frontend/components/checkout/checkout-form.tsx`
  - Line 58: Added `saveShippingAddress` state
  - Line 232-270: Updated submit logic
  - Line 410-510: Address selection UI
  - Line 656-673: Save address checkbox

## 📊 Database

### Address Model (Không thay đổi)
```prisma
model Address {
  id        String   @id @default(cuid())
  userId    String?  // ← NULL nếu là địa chỉ tạm
  
  firstName String
  lastName  String
  address1  String
  // ...
}
```

**Điểm chính:**
- `userId` có thể NULL → Hỗ trợ địa chỉ tạm
- Các địa chỉ tạm không liên kết với user nào
- Query địa chỉ của user: `where: { userId: user.id }`

## 🧪 Testing Guide

### Test Case 1: Chọn địa chỉ có sẵn ✅
1. Login với tài khoản có địa chỉ đã lưu
2. Add sản phẩm vào cart → Checkout
3. **Expected:** Danh sách địa chỉ hiển thị
4. Chọn một địa chỉ → Submit
5. **Expected:** 
   - Console log: `✅ Using existing address ID: ...`
   - Order tạo thành công
   - Không tạo address mới trong database

### Test Case 2: Nhập địa chỉ mới + Lưu ✅
1. Login
2. Checkout → Chọn "Sử dụng địa chỉ mới"
3. Nhập thông tin địa chỉ
4. **Check:** ☑ "Lưu địa chỉ này"
5. Submit
6. **Expected:**
   - Console: `✅ Created and saved new shipping address: ...`
   - Address mới xuất hiện trong `/account/addresses`
   - `userId` = current user ID

### Test Case 3: Nhập địa chỉ mới + KHÔNG lưu ✅
1. Login
2. Chọn "Sử dụng địa chỉ mới"
3. **Uncheck:** ☐ "Lưu địa chỉ này"
4. Submit
5. **Expected:**
   - Console: `✅ Created temporary shipping address (not saved): ...`
   - Address KHÔNG xuất hiện trong `/account/addresses`
   - `userId` = null

### Test Case 4: Guest checkout ✅
1. Logout
2. Add to cart → Checkout
3. Nhập email, phone, địa chỉ
4. **Expected:**
   - Không hiển thị danh sách địa chỉ
   - Không có checkbox "Lưu địa chỉ"
   - Submit tạo address tạm với `userId = null`

## 🔄 Backward Compatibility

### ✅ Hoàn toàn tương thích ngược
- Nếu frontend cũ gửi chỉ `shippingAddress` → Backend vẫn hoạt động
- Không cần migration database
- Không breaking changes

### Migration (Optional)
Xóa địa chỉ tạm cũ không được sử dụng:

```sql
DELETE FROM "Address" 
WHERE "userId" IS NULL 
AND id NOT IN (
  SELECT "shippingAddressId" FROM "Order" WHERE "shippingAddressId" IS NOT NULL
  UNION
  SELECT "billingAddressId" FROM "Order" WHERE "billingAddressId" IS NOT NULL
);
```

## 🚀 Benefits

### User Experience
- ✅ Checkout nhanh hơn (chọn địa chỉ có sẵn)
- ✅ Không phải nhập lại địa chỉ mỗi lần
- ✅ Có quyền kiểm soát việc lưu địa chỉ
- ✅ UX chuẩn e-commerce (Shopee, Lazada)

### System
- ✅ Giảm trùng lặp địa chỉ trong database
- ✅ Data sạch hơn
- ✅ Dễ quản lý địa chỉ của user

### Privacy
- ✅ User có thể checkout mà không lưu địa chỉ
- ✅ Phù hợp cho địa chỉ tạm thời (văn phòng, khách sạn)

## 📝 Documentation

- **Full guide:** [docs/features/ADDRESS_MANAGEMENT.md](../features/ADDRESS_MANAGEMENT.md)
- **API Spec:** Backend accepts both `shippingAddressId` OR `shippingAddress`
- **Frontend:** Checkbox component in checkout form

## 🔮 Future Improvements

1. **Quick edit address** - Sửa địa chỉ trực tiếp tại checkout
2. **Set default** - Đặt địa chỉ mặc định ngay tại checkout
3. **Address validation** - Tích hợp Google Maps API
4. **Auto-complete** - Gợi ý địa chỉ
5. **Same as billing** - Checkbox "Địa chỉ thanh toán giống giao hàng"

## 👥 Credits

- **Implementation:** January 29, 2026
- **Status:** ✅ Ready for testing
