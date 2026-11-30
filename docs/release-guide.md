# Hướng dẫn phát hành phiên bản

Ứng dụng được lưu trữ hoàn toàn trên GitHub:

- **GitHub Pages** triển khai mỗi khi có commit mới trên `main` (`.github/workflows/deploy.yml`).
- **GitHub Releases** được tạo tự động khi push tag `vX.Y.Z` (`.github/workflows/release.yml`).

Phiên bản lấy từ `package.json`, được nhúng vào app lúc build (`__APP_VERSION__`).

## Quy trình

Đứng ở nhánh `main`, đã commit hết thay đổi, rồi chạy:

```bash
npm run release
```

Script (`scripts/release.js`) sẽ:

1. Kiểm tra đang ở `main`, cây làm việc sạch và không đi sau `origin/main`.
2. In trước danh sách thay đổi kể từ tag gần nhất.
3. Cho chọn phiên bản: giữ nguyên / patch / minor (mặc định) / major / tự nhập.
4. Cập nhật `package.json` + `package-lock.json`, chạy `npm run build` (gồm `vue-tsc`).
   Build lỗi thì tự khôi phục version cũ.
5. Hỏi xác nhận rồi commit `chore(release): vX.Y.Z`, tạo annotated tag `vX.Y.Z`,
   push `main` và tag lên `origin`.

| Lệnh | Ý nghĩa |
| --- | --- |
| `npm run release` | Menu tương tác |
| `npm run release:patch` | Sửa lỗi: 1.0.0 → 1.0.1 |
| `npm run release:minor` | Tính năng mới: 1.0.0 → 1.1.0 |
| `npm run release:major` | Thay đổi lớn: 1.0.0 → 2.0.0 |
| `npm run release -- 1.2.3` | Đặt version cụ thể |
| `npm run release -- --push` | Không hỏi lại trước khi commit/tag/push |
| `npm run release -- --no-git` | Chỉ đổi version và build, không đụng Git |
| `npm run release:notes` | Xem trước release notes kể từ tag gần nhất |

## Release notes

`scripts/release-notes.js` gom commit theo [Conventional Commits](https://www.conventionalcommits.org/):

| Tiền tố commit | Mục trong release notes |
| --- | --- |
| `feat:` | ✨ Features |
| `fix:` | 🐛 Bug fixes |
| `perf:` | ⚡ Performance |
| `refactor:`, `style:` | ♻️ Improvements |
| `docs:` | 📝 Documentation |
| `feat!:` / `fix!:` … | ⚠️ Breaking changes |
| `chore:`, `ci:`, `build:`, `test:` | Ẩn |

Vì vậy hãy viết commit message rõ ràng, hướng tới người dùng — nó chính là nội dung changelog.
Có thể sửa tay nội dung trên trang GitHub Release sau khi workflow chạy xong.

## Hiển thị trong ứng dụng

- Footer hiển thị số phiên bản (vd. `v1.1.0`), bấm vào mở ghi chú phát hành trên GitHub.
- Người dùng cũ mở app sau khi cập nhật sẽ thấy thông báo một lần
  “Đã cập nhật lên vX.Y.Z” kèm nút **Có gì mới**. Người dùng mới mở lần đầu thì không.

## Pre-commit hook

`npm install` chạy script `prepare`, đặt `core.hooksPath=.githooks`. Hook `.githooks/pre-commit`
chạy `vue-tsc` khi có file `.ts`/`.vue` được commit và `node --check` cho `scripts/*.js`.
