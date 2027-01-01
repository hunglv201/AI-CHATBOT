# Ngũ Linh Hợp Thể: thiết kế bản chơi thử

Trạng thái: đã duyệt trong hội thoại (2027-01-01).

## Mục đích
Game 3D lấy cảm hứng từ thể loại robot hợp thể, với robot và tên gọi mới, không dùng thiết kế của Toei.
Người chơi mục tiêu chưa được nêu; tạm giả định là người chơi phổ thông, dùng máy tính hoặc điện thoại.

## Mục tiêu: một trận 5-7 phút
1. Điều khiển và đổi giữa năm linh thú, dẹp quân địch để nạp năng lượng.
2. Quái hóa khổng lồ; năm linh thú ghép lại trong đoạn phim ngắn có thể bỏ qua.
3. Đấu trùm: đấm, đỡ, né, chiêu của từng bộ phận.
4. Phá giáp trùm, bấm đúng nhịp để kết liễu.

| Linh thú | Bộ phận | Chiêu |
|---|---|---|
| Rồng | thân và đầu | phun lửa |
| Trâu | tay phải | đấm phá giáp |
| Chim Lạc | tay trái | bắn xa |
| Hổ | chân phải | lao nhanh |
| Rùa | chân trái | khiên và dậm đất |

Điểm riêng: trùm đánh văng một bộ phận (không bao giờ là thân). Chiêu đó mất đến khi
nhặt lại, hoặc lắp tạm một bộ phận khác vào chỗ trống.

Một thành phố phá hủy được, một robot, một trùm, một người chơi.

## Ngoài phạm vi
Chơi hai người, thêm robot, cốt truyện, lưu tiến trình, công cụ tạo 3D trả phí.

## Cần tránh
Camera kẹt góc, tụt khung hình, đòn đánh nhẹ như người thường, phim ghép không bỏ qua được.

## Các hướng đã cân nhắc
- **Three.js (chọn):** mở trình duyệt là chơi; phải tự viết va chạm và hiệu ứng.
- Godot 4: có sẵn công cụ, nhưng phải cài hoặc xuất bản nặng hơn.
- Unity/UE5: hình ảnh mạnh nhất, quá nặng cho bản thử.

## Người làm quyết định
Mô hình dựng từ khối hình học, âm thanh tổng hợp bằng Web Audio, luật chơi tách khỏi
phần hiển thị để kiểm thử bằng Node. Có bàn phím và nút cảm ứng.
