# Evidence kiểm thử: game Cầu Phố (`cau-pho.html`)

Chạy trên Chromium headless, đồ họa giả lập bằng CPU. Người chơi giả lập chỉ gửi sự kiện phím hoặc chạm như người thật.

| # | Kiểm tra | Kết quả | Evidence |
|---|---|---|---|
| 1 | Cầu trong sân, ra ngoài, chạm vạch, rúc lưới | Đạt | kiểm tra logic |
| 2 | Giao cầu đúng ô chéo; sai ô hoặc chưa qua vạch ngắn thì mất điểm | Đạt | kiểm tra logic |
| 3 | Kết ván: cách 2 điểm, trần 21 (ván 15), 30 (ván 21), 11 (ván 7) | Đạt | kiểm tra logic |
| 4 | Điểm chẵn giao bên phải, lẻ bên trái | Đạt | kiểm tra logic |
| 5 | Vận tốc rơi tối đa của cầu 6,80 m/s | Đạt | kiểm tra logic |
| 6 | Đánh trọn ván với máy Dễ, Vừa, Khó (chạm 7) | Đạt | 01, 02, 03, 04 |
| 7 | Đấu lại sau khi hết ván | Đạt | kiểm tra logic |
| 8 | Tập luyện đủ 6 bài | Đạt | 05 |
| 9 | Hai người, cả hai bộ phím đều đánh được | Đạt | 06 |
| 10 | Tạm dừng, nhớ cài đặt sau khi tải lại | Đạt | 07 |
| 11 | Điện thoại 390×844: menu, nút giao cầu, cần di chuyển, không tràn ngang | Đạt | 08, 09 |
| 12 | Nhân vật nhìn gần | Xem bằng mắt | 10, 11 |
| 13 | Góc nhìn cao và góc nhìn gần khi lùi cuối sân | Xem bằng mắt | 12, 13 |

Video: `video-choi-thu.mp4` (quay trước lần chỉnh góc nhìn cao và thẻ phím tự ẩn)

## Chưa kiểm tra

- Độ mượt trên máy có card đồ họa và trên điện thoại thật.
- Âm thanh (môi trường kiểm thử không có loa).
