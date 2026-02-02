# Admin Session Expiry Auto-Logout Fix

## Vấn đề

Khi session admin hết hạn, tất cả API calls trả về **401 Unauthorized**, nhưng hệ thống không tự động logout và redirect về trang login. User phải manually logout.

### Lỗi trước khi sửa:
```
127.0.0.1:5002/api/orders?page=1&limit=20:1   Failed to load resource: 401 (Unauthorized)
127.0.0.1:5002/api/orders/stats/summary:1   Failed to load resource: 401 (Unauthorized)
OrdersList.tsx:88  Error fetching orders: Error: Session không hợp lệ hoặc đã hết hạn
OrdersList.tsx:99  Error fetching stats: Error: Session không hợp lệ hoặc đã hết hạn
127.0.0.1:5002/api/auth/admin/logout:1   Failed to load resource: 401 (Unauthorized)
```

## Giải pháp

### 1. Auto-logout on 401 Response

Thêm interceptor vào `apiCall()` để tự động xử lý 401:

**File:** `admin/src/lib/api.ts`

```typescript
async function apiCall<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(!options.body || !(options.body instanceof FormData)),
      ...options.headers,
    },
  });

  // ✅ Handle 401 Unauthorized - Session expired
  if (response.status === 401) {
    console.warn('🔒 Session expired (401). Logging out...');
    
    // Clear auth state from localStorage
    try {
      const persistRoot = localStorage.getItem('persist:root');
      if (persistRoot) {
        const parsed = JSON.parse(persistRoot);
        if (parsed.auth) {
          const authState = JSON.parse(parsed.auth);
          authState.user = null;
          authState.token = null;
          authState.isAuthenticated = false;
          parsed.auth = JSON.stringify(authState);
          localStorage.setItem('persist:root', JSON.stringify(parsed));
        }
      }
    } catch (error) {
      console.error('Error clearing auth state:', error);
      localStorage.clear(); // Fallback
    }
    
    // Redirect to login page
    window.location.href = '/login';
    
    throw new Error('Session không hợp lệ hoặc đã hết hạn');
  }

  // Continue normal error handling
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Network error' }));
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}
```

### 2. Ignore 401 trong Manual Logout

Khi user click logout, nếu session đã hết hạn, API logout sẽ trả về 401. Cần ignore error này:

**File:** `admin/src/layouts/DashboardLayout.tsx`

```typescript
const handleLogout = async () => {
  try {
    if (token) {
      try {
        await fetch('http://127.0.0.1:5002/api/auth/admin/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      } catch (logoutError) {
        // ✅ Ignore logout API errors (session might already be expired)
        console.warn('Logout API failed (ignored):', logoutError);
      }
    }
    dispatch(logout());
    toast.success('Đăng xuất thành công!');
  } catch (error) {
    dispatch(logout());
  }
};
```

## Flow hoạt động

### Kịch bản 1: Session hết hạn khi đang sử dụng

```
1. User đang xem danh sách orders
2. Session Redis hết hạn (30 phút không hoạt động)
3. User click refresh hoặc navigate
4. API call → 401 Unauthorized
5. ✅ apiCall() intercept → Clear localStorage → Redirect /login
6. User thấy trang login với thông báo session hết hạn
```

### Kịch bản 2: Manual logout với session đã hết hạn

```
1. User click nút "Đăng xuất"
2. handleLogout() gọi logout API
3. API trả về 401 (session đã hết hạn)
4. ✅ Ignore error → dispatch(logout()) → Redirect /login
5. User logout thành công (không thấy error)
```

### Kịch bản 3: Session còn hiệu lực

```
1. User click "Đăng xuất"
2. Logout API thành công → Redis xóa session
3. dispatch(logout()) → Clear localStorage
4. Redirect /login
5. ✅ Logout bình thường
```

## Testing

### Test 1: Session hết hạn tự động
1. Login vào admin panel
2. Đợi 30 phút (hoặc xóa session trong Redis manually)
3. Click vào bất kỳ menu nào (Orders, Products, etc.)
4. **Expected:** Tự động redirect về `/login`
5. **Expected:** LocalStorage đã bị clear

### Test 2: Manual logout với session hết hạn
1. Login
2. Xóa session trong Redis:
   ```bash
   redis-cli
   > DEL admin:session:<token>
   ```
3. Click nút "Đăng xuất"
4. **Expected:** Logout thành công, không có error 401 trong console
5. **Expected:** Redirect về `/login`

### Test 3: Logout bình thường
1. Login
2. Sử dụng admin panel
3. Click "Đăng xuất"
4. **Expected:** Logout API success
5. **Expected:** Toast "Đăng xuất thành công!"
6. **Expected:** Redirect về `/login`

## Debug

### Kiểm tra session trong Redis
```bash
redis-cli
> KEYS admin:session:*
> TTL admin:session:<token>
> GET admin:session:<token>
```

### Console logs
Khi 401 xảy ra:
```
🔒 Session expired (401). Logging out...
```

Khi logout với session hết hạn:
```
Logout API failed (ignored): ...
```

## Configuration

### Session timeout (Backend)
File: `backend/src/middlewares/auth.js`

```javascript
// Admin session: 30 minutes
const ADMIN_SESSION_TTL = 30 * 60; // 1800 seconds
```

### Auto-redirect URL (Frontend)
File: `admin/src/lib/api.ts`

```typescript
// Redirect to login page
window.location.href = '/login';
```

Có thể thay đổi thành:
```typescript
window.location.href = '/login?expired=true';
```

Để hiển thị message "Session đã hết hạn, vui lòng đăng nhập lại"

## Benefits

✅ **UX tốt hơn** - User không bị stuck khi session hết hạn  
✅ **Tự động** - Không cần manual logout  
✅ **Clear state** - LocalStorage được clear sạch  
✅ **Consistent** - Xử lý 401 ở mọi API call  
✅ **Robust** - Ignore logout errors khi session đã hết hạn  

## Related Files

- `admin/src/lib/api.ts` - API client with 401 interceptor
- `admin/src/layouts/DashboardLayout.tsx` - Logout handler
- `backend/src/middlewares/auth.js` - Session validation

## Future Improvements

1. **Session refresh** - Auto-refresh token before expiry
2. **Idle timer** - Cảnh báo user trước khi hết hạn (countdown modal)
3. **Remember me** - Longer session cho "Remember me" option
4. **Activity tracking** - Extend session khi user active
5. **Expired message** - Hiển thị lý do logout (expired vs manual)
