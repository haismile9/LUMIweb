# Quản lý Địa chỉ trong Checkout

## Tổng quan

Hệ thống cho phép user **chọn địa chỉ có sẵn** hoặc **nhập địa chỉ mới** khi checkout, với tùy chọn lưu địa chỉ mới vào danh sách.

## Flow hoạt động

### 1. User đã đăng nhập + Có địa chỉ đã lưu

```
┌─────────────────────────────────────┐
│  Danh sách địa chỉ đã lưu           │
│  ○ Địa chỉ 1 (Mặc định)            │
│  ○ Địa chỉ 2                        │
│  ○ Sử dụng địa chỉ mới              │
└─────────────────────────────────────┘
```

**Khi chọn địa chỉ có sẵn:**
- Frontend gửi: `shippingAddressId: "address_id"`
- Backend sử dụng địa chỉ đó
- ✅ **KHÔNG tạo địa chỉ mới**

**Khi chọn "Sử dụng địa chỉ mới":**
- Hiện form nhập địa chỉ
- Checkbox: "Lưu địa chỉ này để sử dụng cho lần mua hàng sau"
- Frontend gửi:
  ```json
  {
    "shippingAddress": { ... },
    "saveShippingAddress": true/false
  }
  ```
- Backend:
  - `saveShippingAddress = true` → Tạo địa chỉ mới, gắn với `userId`
  - `saveShippingAddress = false` → Tạo địa chỉ tạm, `userId = null`

### 2. User đã đăng nhập + Chưa có địa chỉ

```
┌─────────────────────────────────────┐
│  💡 Bạn chưa có địa chỉ đã lưu      │
│                                     │
│  [Form nhập địa chỉ]                │
│  ☑ Lưu địa chỉ này                  │
└─────────────────────────────────────┘
```

### 3. User CHƯA đăng nhập (Guest)

```
┌─────────────────────────────────────┐
│  [Form nhập địa chỉ]                │
│  (Không có checkbox "Lưu")          │
└─────────────────────────────────────┘
```

- Luôn tạo địa chỉ tạm với `userId = null`
- Không có option lưu địa chỉ

---

## API Changes

### Backend: `POST /api/orders`

**Request Body (Old):**
```json
{
  "shippingAddress": {
    "firstName": "Nguyễn",
    "lastName": "Hải",
    "address1": "607 Xô Viết Nghệ Tĩnh",
    "city": "Hồ Chí Minh",
    "province": "Bình Thạnh",
    "country": "VN",
    "phone": "0123456789"
  }
}
```

**Request Body (New - Sử dụng địa chỉ có sẵn):**
```json
{
  "shippingAddressId": "cm123abc456",
  // Không cần gửi shippingAddress
}
```

**Request Body (New - Nhập địa chỉ mới & Lưu):**
```json
{
  "shippingAddress": {
    "firstName": "Nguyễn",
    "lastName": "Hải",
    "address1": "607 Xô Viết Nghệ Tĩnh",
    "city": "Hồ Chí Minh",
    "province": "Bình Thạnh",
    "country": "VN",
    "phone": "0123456789"
  },
  "saveShippingAddress": true  // ← NEW: Lưu vào danh sách
}
```

**Request Body (New - Nhập địa chỉ mới & KHÔNG lưu):**
```json
{
  "shippingAddress": { ... },
  "saveShippingAddress": false  // ← Tạo địa chỉ tạm
}
```

### Backend Logic

```javascript
// 1. Nếu có shippingAddressId → Dùng địa chỉ có sẵn
if (shippingAddressId) {
  finalShippingAddressId = shippingAddressId;
}

// 2. Nếu có shippingAddress object
else if (shippingAddress) {
  if (saveShippingAddress && userId) {
    // Lưu vào database với userId
    const address = await prisma.address.create({
      data: { ...shippingAddress, userId }
    });
    finalShippingAddressId = address.id;
  } else {
    // Tạo địa chỉ tạm (userId = null)
    const tempAddress = await prisma.address.create({
      data: { ...shippingAddress, userId: null }
    });
    finalShippingAddressId = tempAddress.id;
  }
}
```

---

## Frontend Implementation

### State Management

```typescript
const [selectedAddressId, setSelectedAddressId] = useState<string>('');
const [useNewAddress, setUseNewAddress] = useState(false);
const [saveShippingAddress, setSaveShippingAddress] = useState(true);
```

### Submit Logic

```typescript
const orderData: any = { ... };

// Add shipping address
if (selectedAddressId && !useNewAddress) {
  // Sử dụng địa chỉ có sẵn
  orderData.shippingAddressId = selectedAddressId;
} else {
  // Nhập địa chỉ mới
  orderData.shippingAddress = { ... };
  if (user) {
    orderData.saveShippingAddress = saveShippingAddress;
  }
}
```

---

## Database Schema

### Address Model

```prisma
model Address {
  id        String   @id @default(cuid())
  userId    String?  // NULL nếu là địa chỉ tạm
  
  firstName String
  lastName  String
  address1  String
  address2  String?
  city      String
  province  String?
  country   String   @default("VN")
  phone     String?
  
  isDefault Boolean  @default(false)
  
  user      User?    @relation(fields: [userId], references: [id])
  
  shippingOrders Order[] @relation("ShippingAddress")
  billingOrders  Order[] @relation("BillingAddress")
}
```

### Địa chỉ tạm (Temporary Address)

- `userId = null`
- Không hiển thị trong danh sách địa chỉ của user
- Chỉ gắn với order cụ thể
- Dùng cho guest checkout hoặc user không muốn lưu

---

## Testing

### Test Case 1: User chọn địa chỉ có sẵn
1. Login
2. Vào checkout
3. Chọn địa chỉ từ danh sách
4. ✅ Order sử dụng `shippingAddressId`
5. ✅ KHÔNG tạo address mới

### Test Case 2: User nhập địa chỉ mới + Lưu
1. Login
2. Vào checkout
3. Chọn "Sử dụng địa chỉ mới"
4. Check ☑ "Lưu địa chỉ này"
5. Submit
6. ✅ Tạo address mới với `userId`
7. ✅ Address xuất hiện trong `/account/addresses`

### Test Case 3: User nhập địa chỉ mới + KHÔNG lưu
1. Login
2. Chọn "Sử dụng địa chỉ mới"
3. Uncheck ☐ "Lưu địa chỉ này"
4. Submit
5. ✅ Tạo address tạm với `userId = null`
6. ✅ Address KHÔNG xuất hiện trong `/account/addresses`

### Test Case 4: Guest checkout
1. Không login
2. Nhập địa chỉ
3. Submit
4. ✅ Tạo address tạm với `userId = null`

---

## Benefits

### ✅ Ưu điểm
1. **User có toàn quyền kiểm soát** - Quyết định địa chỉ nào được sử dụng và lưu
2. **UX tốt** - Giống Shopee, Lazada, Amazon
3. **Tránh trùng lặp** - Không tạo địa chỉ mới mỗi lần đặt hàng
4. **Linh hoạt** - Hỗ trợ cả logged-in và guest users
5. **Privacy** - User có thể checkout mà không lưu địa chỉ

### 🔄 So sánh với cách cũ

| Tính năng | Cũ | Mới |
|-----------|-----|-----|
| Chọn địa chỉ có sẵn | ❌ Không | ✅ Có |
| Tạo địa chỉ mỗi lần checkout | ✅ Luôn tạo | ✅ Tùy chọn |
| Lưu địa chỉ | ✅ Tự động | ✅ User quyết định |
| Guest checkout | ✅ Có | ✅ Có |
| Trùng lặp địa chỉ | ❌ Có | ✅ Không |

---

## Migration Notes

### Không cần migration

- API **backward compatible**
- Nếu frontend gửi `shippingAddress` (cũ) → Backend vẫn hoạt động bình thường
- Nếu frontend gửi `shippingAddressId` (mới) → Backend sử dụng địa chỉ có sẵn

### Cleanup (Optional)

Xóa các địa chỉ tạm cũ (không gắn với user nào):

```sql
-- Xóa địa chỉ tạm không được dùng trong order nào
DELETE FROM "Address" 
WHERE "userId" IS NULL 
AND id NOT IN (
  SELECT "shippingAddressId" FROM "Order" WHERE "shippingAddressId" IS NOT NULL
  UNION
  SELECT "billingAddressId" FROM "Order" WHERE "billingAddressId" IS NOT NULL
);
```

---

## Files Changed

### Backend
- [ordersControllers.js](../../backend/src/controllers/ordersControllers.js#L77-L340)
  - Added `shippingAddressId`, `billingAddressId` params
  - Added `saveShippingAddress`, `saveBillingAddress` flags
  - Logic to reuse existing addresses or create new ones

### Frontend
- [checkout-form.tsx](../../frontend/components/checkout/checkout-form.tsx#L48-L280)
  - Added state for `selectedAddressId`, `useNewAddress`, `saveShippingAddress`
  - UI for address selection
  - Checkbox "Lưu địa chỉ này"
  - Updated submit logic

---

## Future Enhancements

1. **Set default address** - Button để set địa chỉ mặc định
2. **Quick edit** - Sửa địa chỉ ngay tại checkout
3. **Address validation** - Kiểm tra địa chỉ hợp lệ (Google Maps API)
4. **Auto-complete** - Gợi ý địa chỉ khi nhập
5. **Billing address** - Tương tự shipping address
