# Sương Giang: Dựng làng · Giữ đất

Game chiến thuật thời gian thực lấy bối cảnh làng Việt, chạy ngay trên trình duyệt điện thoại và máy tính. Không cần cài đặt, chơi miễn phí. Game được làm với sự hỗ trợ của AI.

## Cách chạy

Toàn bộ game nằm trong một file duy nhất: [`index.html`](./index.html).

- Mở trực tiếp `index.html` bằng trình duyệt, hoặc
- chạy một máy chủ tĩnh rồi vào `http://localhost:8000`:

```bash
cd game-fable
python3 -m http.server 8000
```

## Bạn làm gì trong game

- Dựng làng từ Đình làng: nhà sàn, ruộng lúa, kho lẫm, trại lính, chòi canh, tường thành, cổng thành, chuồng voi ngựa, lò rèn, xưởng công thành, trại chăn nuôi, bến thuyền, chùa, chợ, Bảo tháp.
- Nuôi dân làng đi gặt lúa, đốn củi, săn bắt, rồi luyện quân đánh với phe đối thủ (Trại Sơn).
- Lên đời để nhà và nhân vật đổi hình, mở thêm binh chủng.

## Quân đội và nhân vật

- Binh chủng: lính giáo, cung thủ, nỏ, kỵ binh, voi chiến, máy bắn đá, thuyền chiến.
- Nhân vật đặc biệt: tướng quân, nữ tướng, thầy lang (tự chữa thương cho quân ở gần), thầy tu.
- 5 bộ trang phục cho lính: Nguyên bản, Cấm vệ, Dạ hành, Bộ đội, Cơ giáp.

## Thế giới sống động

- 13 loài thú hoang: hổ, cá sấu, voi, tê giác, gấu, sói, trâu rừng, lợn rừng, ngựa hoang, khỉ, công, hươu, rắn. Có thể dỗ voi về làng; làng có thể nuôi gà, heo, bò.
- Ngày đêm, bốn mùa, mưa, sương mù, đom đóm, chim và cá.
- 6 loại bản đồ: Đồng bằng, Sông lớn, Rừng rậm, Hồ lớn, Vịnh biển, Thảo nguyên, cộng bản đồ ngẫu nhiên. 4 cỡ từ Nhỏ đến Rất lớn.

## Chế độ chơi

- Chế độ: 1 đấu 1, 1 đấu 2, 2 đấu 2.
- Độ khó: Dễ, Vừa, Khó.
- Tốc độ: x1, x1.5, x2.
- **Tự chơi**: máy chơi hộ bạn bằng 70% sức đối thủ, để học cách làm hoặc xem làng lớn lên.
- Tự động lưu ván chơi trong trình duyệt.
- Bảng điểm cuối ván so sánh phe bạn và đối thủ.
- Giao diện tối ưu cho điện thoại, hạn chế phải cuộn.

## Mã bí mật

Nhập trong trình đơn của game:

| Mã | Tác dụng |
|---|---|
| `LUAGAO` | Nhận 1000 lương |
| `GOLIM` | Nhận 1000 gỗ |
| `VANGBAC` | Nhận 1000 vàng |
| `PHATTAI` | Nhận 1000 mỗi loại tài nguyên |
| `XAYNHANH` | Xây xong ngay mọi công trình và nghiên cứu đang làm |
| `SUONGTAN` | Xoá sương mù, nhìn thấy cả bản đồ (nhập lần nữa để tắt) |
| `XINLINH` | Nhận ngay 6 lính ngẫu nhiên đứng cạnh Đình làng |
| `LUYENNHANH` | Luyện quân nhanh gấp 6 lần (nhập lần nữa để tắt) |
| `DOIAO` | Lính khoác ngẫu nhiên một bộ trang phục (nhập lại để đổi bộ khác) |

## Về kênh TikTok

Video giới thiệu game được làm bằng skill `suong-giang-tiktok` trong thư mục [`.claude/skills`](../.claude/skills/suong-giang-tiktok/SKILL.md): quay cảnh trong game, giọng đọc, phụ đề, caption và lịch đăng.
