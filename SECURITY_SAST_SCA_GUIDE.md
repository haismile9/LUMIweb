# Security Auditing Guide (SAST & SCA)

Tài liệu này hướng dẫn quy trình kiểm tra bảo mật định kỳ cho hệ thống H-MMS. Quy trình bao gồm Phân tích mã nguồn tĩnh (SAST), Kiểm tra thư viện phụ thuộc (SCA), và Quét rò rỉ mã bí mật (Secret Scanning).

## 1. Công cụ sử dụng
- **Semgrep:** Công cụ SAST giúp quét mã nguồn để tìm các lỗ hổng bảo mật (ví dụ: hardcode hash, injection, cấu hình sai).
- **Snyk:** Công cụ SCA giúp phân tích `package.json`, `pnpm-workspace.yaml` để tìm các lỗ hổng từ thư viện bên thứ ba (Dependencies).
- **Gitleaks:** Công cụ Secret Scanning giúp quét toàn bộ lịch sử Git để phát hiện mật khẩu, API keys, hoặc tokens vô tình bị push lên repo.

---

## 2. Quy trình Quét và Xử lý Lỗi

### A. Quét SAST bằng Semgrep
Yêu cầu: Cài đặt Python và Pip.

**1. Cài đặt và Chạy Semgrep:**
```powershell
pip install semgrep
semgrep --config auto .
```

**2. Xử lý Lỗi (False Positives):**
- Nếu Semgrep báo lỗi ở các đoạn mã cố tình làm giả (ví dụ: `dummyHash` chống Timing Attack), thêm comment `// nosemgrep` vào ngay trước dòng code đó để bỏ qua.
```typescript
// nosemgrep
const dummyHash = '$2b$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
```
- Các cảnh báo từ những thư viện không phải do chúng ta viết (như cấu hình Github Actions hoặc Submodule bên ngoài) có thể cân nhắc bỏ qua.

### B. Quét SCA bằng Snyk
Yêu cầu: Đã cài đặt Node.js và có tài khoản Snyk.

**1. Xác thực và Chạy Snyk:**
Do dự án sử dụng `pnpm` workspace, bạn phải thêm cờ `--all-projects`.
```powershell
npx snyk auth
npx snyk test --all-projects
```

**2. Xử lý Lỗi (Remediation):**
- Đa số lỗi bảo mật từ Snyk đều đến từ các thư viện cũ. Cách giải quyết tốt nhất là nâng cấp các thư viện trong Monorepo bằng pnpm:
```powershell
pnpm update --recursive
```
- Bạn cũng có thể dùng công cụ tự sửa (nếu được hỗ trợ):
```powershell
npx snyk fix --all-projects
```

### C. Quét Lộ lọt Bí mật bằng Gitleaks
Yêu cầu: Cài đặt Docker (Môi trường Windows).

**1. Chạy Gitleaks qua Docker:**
Quét toàn bộ lịch sử Git để tìm bí mật bị rò rỉ:
```powershell
docker run -v ${PWD}:/repo zricethezav/gitleaks:latest detect --source /repo -v
```

**2. Xử lý Lỗi (False Positives):**
- Đôi khi Gitleaks sẽ bắt nhầm các dummy token có trong các file template (ví dụ: README của NestJS). 
- Tuyệt đối KHÔNG viết lại lịch sử Git (Rewrite History) trừ khi đó là mật khẩu thực sự nguy hiểm ở Production.
- Để bỏ qua các cảnh báo giả, hãy ghi nhận lại `Commit Hash` của lỗi đó và thêm vào file `.gitleaksignore` ở thư mục gốc:
```toml
# .gitleaksignore
[allowlist]
description = "Ignore dummy token from early commit history"
commits = [ "5a4c131bf604793d6036761ef16eceb9aeddbf6e" ]
```

---

## 3. Lịch trình Đề xuất
- **Trước mỗi đợt Release lớn:** Chạy toàn bộ 3 công cụ trên.
- **Tích hợp CI/CD (Tùy chọn):** Có thể cấu hình Github Actions để chạy Semgrep và Snyk mỗi khi có Pull Request mới để chặn sớm các dòng code chứa lỗ hổng.
