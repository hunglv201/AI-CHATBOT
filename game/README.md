# Ngũ Linh Hợp Thể

Game 3D một người chơi: năm linh thú máy hợp thể thành robot và đánh trùm Xương Cuồng.

Chạy: `npm start` rồi mở http://localhost:8080. Kiểm thử: `npm test`. Xem cân bằng: `node test/bot.js run`.

- `js/logic.js`: luật chơi và các con số cân bằng (`BOSS`, `ROBOT`, `MOVES`, `BEASTS`)
- `js/models.js`, `js/world.js`, `js/fx.js`, `js/audio.js`: hình, thành phố, hiệu ứng, âm thanh
- `js/main.js`: điều khiển, camera, giao diện

## Mã bên thứ ba
- Three.js 0.170.0 (MIT)
- `vfx-kit.js`, `game-feel.js` của 3AGameFactory (Apache-2.0), xem `vendor/3agamefactory/NOTICE.md`
