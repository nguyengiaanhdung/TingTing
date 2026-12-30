# Hướng dẫn xuất file `.apk` cho **Ting Ting (by EmMay JSC)** trên Android

Môi trường AI Studio hiện chưa cài sẵn Java / Android SDK nên không thể trực tiếp biên dịch file `.apk` tại đây. Tuy nhiên, dự án đã cấu hình sẵn **Capacitor** (`capacitor.config.json`, `appId: vn.emmay.tingting`) và workflow **GitHub Actions** hoàn toàn miễn phí để xuất file **`TingTing-EmMayJSC.apk`** chỉ với vài thao tác:

## Cách 1: Xuất file `.apk` miễn phí bằng GitHub Actions (không cần cài Android Studio)
1. Nhấn nút **GitHub** trong AI Studio để đẩy dự án sang repository GitHub của bạn.
2. Mở repository trên GitHub → chuyển sang tab **Actions**.
3. Chọn workflow **Build Android APK** → nhấn **Run workflow**.
4. Chờ khoảng 3–5 phút để hệ thống tự build, sau đó kéo xuống mục **Artifacts** và tải **`TingTing-Android-APK`** (bên trong là file `TingTing-EmMayJSC.apk`).
5. Chép file `.apk` sang điện thoại Android → mở file → cho phép **Cài đặt ứng dụng từ nguồn không xác định** để cài đặt và sử dụng.

## Cách 2: Build trên máy tính bằng Android Studio
```bash
npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
Trong Android Studio, chọn **Build → Build Bundle(s) / APK(s) → Build APK(s)** để xuất file `.apk`.

## Cách 3: Cài dùng ngay trên Android không cần `.apk` (PWA)
Mở đường dẫn dưới đây bằng **Chrome** trên điện thoại Android → nhấn biểu tượng **⋮ (3 chấm)** → chọn **Cài đặt ứng dụng / Thêm vào Màn hình chính**:
`https://ais-pre-4gs53mf3ixwatoqvfxujmc-507313846550.asia-southeast1.run.app`

## Lưu ý khi phát hành chính thức
- Trong `capacitor.config.json`, `server.url` đang trỏ đến đường dẫn preview để app Android gọi được API quét hóa đơn AI (`/api/scan-receipt`). Khi xuất bản chính thức, hãy đổi `server.url` sang domain HTTPS cố định của EmMay JSC.
