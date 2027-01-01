# Ngũ Linh Hợp Thể Implementation Plan

**Goal:** Một trận robot hợp thể chơi được trên trình duyệt, khoảng 5 phút.
**Architecture:** `logic.js` giữ toàn bộ luật chơi, không biết gì về Three.js, chạy theo bước cố định 1/60 giây. Phần hiển thị chỉ đọc trạng thái và hàng đợi `events`.
**Tech Stack:** JavaScript module, Three.js 0.170.0 để sẵn trong `game/vendor`, `node --test`.
**Spec:** `docs/superpowers/specs/2027-01-01-ngu-linh-hop-the-design.md`
**Cách thực hiện:** làm trực tiếp trong phiên.

## Global Constraints
- Chữ trong game là tiếng Việt; không dùng tên hay thiết kế của Toei.
- Không cần bước build; không tải mã từ nơi khác khi chạy.

## Files
- `game/js/logic.js`: `createGame({seed, easy})`, `step(st, input, dt)`, `startMerge`, `startBoss`, `damageBoss`, `hitRobot`, `detach`
- `game/js/kit.js`: gộp khối hình học; `game/js/models.js`: linh thú, robot, trùm
- `game/js/world.js`: thành phố, bầu trời; `game/js/fx.js`: hạt, vòng, vệt báo đòn
- `game/js/audio.js`: âm thanh; `game/js/main.js`: điều khiển, camera, HUD
- `game/test/logic.test.js`

## Tasks
- [x] 1. Luật chơi và kiểm thử: nạp năng lượng, ghép, giáp, mất/nhặt/lắp bộ phận, kết liễu, thắng/thua
- [x] 2. Mô hình, thành phố, hiệu ứng
- [x] 3. Điều khiển, camera, HUD, âm thanh, cảm ứng
- [x] 4. Chơi thử trong trình duyệt ở cỡ máy tính và điện thoại, cân bằng bằng bot

## Review Focus (mỗi dòng có kiểm thử ở Task 1)
- Trùm đánh văng bộ phận liên tục: không mất thân, không thiếu quá 2 bộ phận cùng lúc.
- Bộ phận rơi ngoài rìa bản đồ: luôn nhặt được.
- Trượt nhịp kết liễu: trận tiếp tục, không kẹt.
- Bỏ qua đoạn ghép ngay lập tức: vào trận bình thường.
- Khung hình giật (dt lớn): không xuyên tường, không ra NaN.
