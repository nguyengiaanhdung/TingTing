# Hướng dẫn đóng gói file `.ipa` và đưa **Ting Ting** lên TestFlight

Môi trường AI Studio chạy trên máy chủ Linux nên không thể tự ký số hay biên dịch file `.ipa` (Apple bắt buộc phải dùng **macOS + Xcode** và chứng chỉ **Apple Developer Program** — 99 USD/năm).

Dự án đã được chuẩn bị sẵn `capacitor.config.json` (`appId: vn.emmay.tingting`) và workflow `.github/workflows/ios-testflight.yml` để bạn đóng gói theo 1 trong 2 cách dưới đây:

## Cách 1: Build trên máy Mac bằng Xcode (khuyến nghị)
1. Đồng bộ dự án sang GitHub (nhấn nút GitHub trong AI Studio) rồi `git clone` về máy Mac.
2. Cài Node.js 22 và Xcode (từ App Store), mở Terminal trong thư mục dự án:
   ```bash
   npm install
   npm run build
   npm install @capacitor/core @capacitor/cli @capacitor/ios
   npx cap add ios
   npx cap sync ios
   npx cap open ios
   ```
3. Trong **Xcode**:
   - Chọn target **App** → tab **Signing & Capabilities** → bật **Automatically manage signing**, chọn **Team** (tài khoản Apple Developer của EmMay JSC).
   - Đặt **Bundle Identifier**: `vn.emmay.tingting`.
   - Thêm mô tả quyền camera (`NSCameraUsageDescription`) trong `Info.plist` để tính năng quét hóa đơn AI mở được camera iPhone.
   - Chọn thiết bị **Any iOS Device (arm64)** → menu **Product → Archive**.
   - Sau khi Archive xong, nhấn **Distribute App → App Store Connect → Upload** để đẩy thẳng lên **TestFlight**.

## Cách 2: Build không cần máy Mac (qua GitHub Actions)
1. Đẩy mã nguồn lên GitHub repository của bạn.
2. Vào **Settings → Secrets and variables → Actions** thêm các secrets:
   - `BUILD_CERTIFICATE_BASE64` (chứng chỉ Apple Distribution `.p12` mã hóa base64)
   - `P12_PASSWORD`
   - `BUILD_PROVISION_PROFILE_BASE64` (file `.mobileprovision` App Store mã hóa base64)
   - `KEYCHAIN_PASSWORD`
   - *(Tùy chọn tự upload TestFlight)*: `APP_STORE_CONNECT_API_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_API_PRIVATE_KEY`
3. Vào tab **Actions** → chọn **Build iOS IPA for TestFlight** → nhấn **Run workflow** để xuất file `.ipa`.

## Lưu ý về API quét hóa đơn AI (`/api/scan-receipt`)
- Trong `capacitor.config.json`, mục `server.url` đang trỏ tạm đến địa chỉ preview để mở được đầy đủ API máy chủ (`POST /api/scan-receipt`).
- Khi phát hành chính thức trên TestFlight/App Store, hãy **Publish** ứng dụng (sau khi bật billing Cloud Run) hoặc triển khai backend riêng có `GEMINI_API_KEY`, rồi đổi `server.url` sang domain HTTPS chính thức của EmMay JSC (ví dụ `https://app.tingting.vn`).
