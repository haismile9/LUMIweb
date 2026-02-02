# Quick Reference: Address Management in Checkout

## 🎯 TL;DR

**Old:** Mỗi lần checkout tạo 1 địa chỉ mới → Trùng lặp  
**New:** User chọn địa chỉ có sẵn hoặc nhập mới + quyết định có lưu không

---

## 🔌 API Quick Reference

### Request Format

**Option 1: Sử dụng địa chỉ có sẵn**
```json
{
  "shippingAddressId": "cm123abc456"
}
```

**Option 2: Nhập địa chỉ mới & Lưu**
```json
{
  "shippingAddress": { ... },
  "saveShippingAddress": true
}
```

**Option 3: Nhập địa chỉ mới & KHÔNG lưu**
```json
{
  "shippingAddress": { ... },
  "saveShippingAddress": false
}
```

---

## 💻 Code Examples

### Backend (ordersControllers.js)

```javascript
// Extract params
const {
  shippingAddressId,
  shippingAddress,
  saveShippingAddress,
  // ...
} = req.body;

// Handle address
if (shippingAddressId) {
  // Use existing
  finalShippingAddressId = shippingAddressId;
} else if (shippingAddress) {
  if (saveShippingAddress && userId) {
    // Save to user
    const addr = await prisma.address.create({
      data: { ...shippingAddress, userId }
    });
    finalShippingAddressId = addr.id;
  } else {
    // Temporary address
    const tempAddr = await prisma.address.create({
      data: { ...shippingAddress, userId: null }
    });
    finalShippingAddressId = tempAddr.id;
  }
}
```

### Frontend (checkout-form.tsx)

```typescript
// State
const [selectedAddressId, setSelectedAddressId] = useState('');
const [saveShippingAddress, setSaveShippingAddress] = useState(true);

// Submit
if (selectedAddressId && !useNewAddress) {
  orderData.shippingAddressId = selectedAddressId;
} else {
  orderData.shippingAddress = formData;
  if (user) {
    orderData.saveShippingAddress = saveShippingAddress;
  }
}
```

---

## 🧪 Quick Test

```bash
# Login với user có địa chỉ
# → Danh sách địa chỉ xuất hiện
# → Chọn 1 địa chỉ → Submit
# → Check console: "Using existing address"

# Chọn "Sử dụng địa chỉ mới"
# → Check ☑ "Lưu địa chỉ"
# → Submit → Check /account/addresses
# → Địa chỉ mới xuất hiện ✅

# Uncheck ☐ "Lưu địa chỉ"
# → Submit → Check /account/addresses
# → Địa chỉ KHÔNG xuất hiện ✅
```

---

## 📂 Files Changed

```
backend/src/controllers/ordersControllers.js
frontend/components/checkout/checkout-form.tsx
docs/features/ADDRESS_MANAGEMENT.md
docs/history/ADDRESS_MANAGEMENT_UPDATE.md
```

---

## ✅ Checklist

- [x] Backend hỗ trợ `shippingAddressId`
- [x] Backend hỗ trợ `saveShippingAddress` flag
- [x] Frontend UI chọn địa chỉ có sẵn
- [x] Frontend checkbox "Lưu địa chỉ"
- [x] Frontend gửi đúng format
- [x] Console logs rõ ràng
- [x] Docs đầy đủ
- [ ] Testing

---

## 🐛 Troubleshooting

**Q: Danh sách địa chỉ không hiển thị?**  
A: Kiểm tra `useGetAddressesQuery` có fetch thành công không. Check Redux DevTools.

**Q: Checkbox "Lưu địa chỉ" không xuất hiện?**  
A: Chỉ hiện khi `user && (useNewAddress || !selectedAddressId)`

**Q: Địa chỉ mới không được lưu?**  
A: Kiểm tra `saveShippingAddress` có được gửi lên backend không. Check Network tab.

**Q: Guest checkout bị lỗi?**  
A: Guest luôn tạo địa chỉ tạm (`userId = null`). Không cần `saveShippingAddress`.

---

## 📚 Full Docs

- [ADDRESS_MANAGEMENT.md](../features/ADDRESS_MANAGEMENT.md) - Hướng dẫn đầy đủ
- [ADDRESS_MANAGEMENT_UPDATE.md](../history/ADDRESS_MANAGEMENT_UPDATE.md) - Changelog chi tiết
