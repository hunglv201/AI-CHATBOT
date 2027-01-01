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
| 8 | Tập luyện đủ 7 bài | Đạt | 05 |
| 9 | Hai người, cả hai bộ phím đều đánh được | Đạt | 06 |
| 10 | Tạm dừng, nhớ cài đặt sau khi tải lại | Đạt | 07 |
| 11 | Điện thoại 390×844: menu, chọn người, nút giao cầu, cần di chuyển, không tràn ngang | Đạt | 08, 09, 16 |
| 12 | Chọn nhân vật cho hai bên, chọn trùng thì đổi chỗ, chỉ số áp vào trận | Đạt | 10, 14 |
| 13 | Chiếu lại: không đổi tỉ số và vị trí, bỏ qua được, tự kết thúc, tắt được | Đạt | 15 |
| 14 | Tuyệt kỹ: chỉ dùng khi khí đầy và đang đánh, trận dừng lúc vận công, không bị kẹt | Đạt | 18 |
| 15 | 16 tuyệt kỹ, mỗi chiêu 45 quả từ vị trí ngẫu nhiên: 720/720 quả rơi trong sân đối thủ | Đạt | kiểm tra logic |
| 16 | Trong trận thật, cả người chơi lẫn máy đều dùng tuyệt kỹ | Đạt | kiểm tra logic |
| 17 | Cân bằng 16 nhân vật (máy đấu máy, 840–960 điểm mỗi người): tỉ lệ thắng điểm 47–54% | Đạt | kiểm tra logic |
| 18 | Nhớ sân, trang phục, nhân vật sau khi tải lại; đổi nhân vật nhiều lần không phình cảnh | Đạt | kiểm tra logic |
| 19 | Biểu cảm và lời thoại hài sau mỗi điểm | Xem bằng mắt | 11, 17 |
| 20 | Năm sân, thêm vỉa hè phố ban đêm | Xem bằng mắt | 19 |
| 21 | Góc nhìn cao và góc nhìn gần khi lùi cuối sân | Xem bằng mắt | 12, 13 |
| 22 | Mỗi sân giữ đúng màu và hoa văn mặt sân, dù mở game ở sân nào | Đạt | kiểm tra logic |
| 23 | 16 nhân vật, mỗi người một tuyệt kỹ riêng | Đạt | 10, 18 |
| 24 | Độ đều chuyển động của quả cầu: chênh lệch bước lớn nhất giữa hai khung hình liền nhau | Đạt: 4% (bản trước 97%) | kiểm tra logic |
| 25 | Khựng khi tung chiêu lần đầu và khi chiêu chạm sân (Đạo Sĩ, phần xử lý của CPU) | Đạt: 16 ms và 6 ms (bản trước 53 ms và 39 ms) | đo thời gian |
| 26 | Tự hạ đồ họa khi máy đuối, giữ nguyên trên máy khóa 30 hình/giây, tôn trọng lựa chọn tay | Đạt | kiểm tra logic |
| 27 | Phản đòn: đón đúng tâm 40/40 lần phản được, đón lệch 0/20; 40/40 quả phản rơi trong sân đối thủ | Đạt | 20 |
| 28 | Đối chiêu khi cả hai cùng có khí; trận đứng yên trong lúc diễn cảnh | Đạt | 20 |
| 29 | Màn giới thiệu đấu thủ: hiện tên, tuyệt kỹ, câu khích tướng; bấm phím hoặc chạm để bỏ qua, không giao cầu nhầm | Đạt | 21 |
| 30 | Thời tiết: nắng, mưa, tuyết, gió lá; đường cầu giống hệt nhau ở cả bốn kiểu | Đạt | 21 |
| 31 | 9 nét mặt, đổi đúng lúc choáng, nghiến răng, hốt hoảng | Đạt | 22 |
| 32 | Võ lâm đại hội: bốc thăm 4 đối thủ khác nhau và trùm cuối, đủ 5 sân, độ khó tăng dần, chạm 7 | Đạt | 23, 24 |
| 33 | Thua thì đấu lại trận đó; tải lại trang vẫn còn vòng đấu; về menu trả lại cài đặt riêng | Đạt | kiểm tra logic |
| 34 | Vô địch: cảnh nâng cúp, mở khóa Hắc Phong | Đạt | 23, 24 |
| 35 | Mở khóa vợt, vệt cầu, màu áo theo số trận thắng; không đổi chỉ số | Đạt | 10 |
| 36 | Dữ liệu lưu bị hỏng vẫn mở được game | Đạt | kiểm tra logic |
| 37 | Góc máy: cầu ra ngoài màn hình 28% thời gian ở bản cũ, còn 11% (chỉ quả lốp rất cao, có mũi tên chỉ); điện thoại 0% | Đạt | 25, 26 |
| 38 | Trợ giúp Nhiều: người chơi giả bấm lệch 0,18 giây, phản xạ 0,4 giây đỡ được 95% số cầu; tắt trợ giúp còn 71% | Đạt | kiểm tra logic |
| 39 | Bấm sớm vẫn trúng, kéo ngược hướng thì nghe theo người chơi, nút nên bấm sáng lên | Đạt | 25, 26 |
| 40 | Menu, bảng điểm, nút đánh, cài đặt, bảng kết quả mới; vừa khung ở 3 cỡ màn hình | Đạt | 25, 26 |
| 41 | Đánh đôi: 260 điểm máy đấu máy, đủ 4 người giao và đánh, đúng người giao, người nhận, ô giao; hai đội 130–130 | Đạt | 27, 28 |
| 42 | Đánh đôi: dải biên 46 cm tính trong sân, đánh đơn tính ngoài | Đạt | kiểm tra logic |
| 43 | Đánh đôi: hai người cùng phe chung bàn phím; quay lại đánh đơn sạch sẽ | Đạt | kiểm tra logic |
| 44 | Chơi online, phòng giả lập 2 trang trễ 60–140 ms: vào phòng, chọn nhân vật, tỉ số hai máy khớp, kết thúc, đấu lại | Đạt | 29 |
| 45 | Chơi online đôi: 3 người và 1 máy, đổi chỗ, vị trí 4 người khớp | Đạt | kiểm tra logic |
| 46 | Online: khách bấm là chạy sau 56–72 ms trên máy thử, không giật vị trí | Đạt | kiểm tra logic |
| 47 | Online: khách rời thì máy đánh thay, chủ phòng rời thì khách được báo, dữ liệu xấu không làm hỏng trận | Đạt | kiểm tra logic |
| 48 | Online với hai tài khoản thật trên trang Claude | Chưa thử được ở đây | |
| 49 | Bong bóng lời thoại không tràn mép màn hình điện thoại | Đạt | ảnh kiểm tra |
| 50 | Online: chủ phòng một mình thấy chỗ của mình và chọn được nhân vật (đã sửa lỗi) | Đạt | kiểm tra logic |
| 51 | Cú đánh có hiệu ứng riêng: đập, chuẩn tâm, chạm thường; bụi chân, vết nứt khi đập trúng sân | Đạt | `31-hieu-ung-danh.jpg` |
| 52 | Tuyệt kỹ: khung hình mực khi chạm cầu, viền sáng nhân vật, hạt không che mặt | Đạt | `32-tuyet-ky-khung-muc.jpg` |
| 53 | Đếm số chạm từ lần thứ 6; chữ "Đập!" và bảng ghi điểm không đè nhau, không che đối thủ | Đạt | kiểm tra logic, `31-hieu-ung-danh.jpg` |
| 54 | Bật "giảm chuyển động" thì không rung, không nhòe, không khung hình mực, vẫn chơi bình thường | Đạt | kiểm tra logic và đọc mã |
| 55 | Thời gian vẽ mỗi khung không tăng (433 ms so với 441 ms bản cũ, máy thử không có card đồ họa) | Đạt | đo trực tiếp |
| 56 | Bản "Phố Hội": ảnh 01–32 và video là thiết kế cũ; ảnh từ 33 trở đi là thiết kế mới | Ghi chú | 33–36 |
| 57 | Cốt truyện 8 hồi: mỗi hồi thua, đấu lại, thắng, xem thoại, nhận sao, lưu, tải lại trang; hồi 8 mở khóa Hắc Phong | Đạt | kiểm tra logic, 36 |
| 58 | 16 tuyệt kỹ nổ đúng lúc cầu chạm sân, không lỗi; thêm 4 nhân vật mặc áo đấu | Đạt | 34 chụp trong trận; 33 là cảnh dựng sẵn để nhìn rõ từng chiêu |
| 59 | 19 cây hiệu ứng (137 lớp) hợp lệ theo schema 4.3 của GameFactory-3A | Đạt | kiểm bằng `jsonschema` |
| 60 | Lưới hiệu ứng được dùng lại, không tăng thêm sau 6 vòng chạy hết các cây | Đạt | kiểm tra logic |
| 61 | Thời gian vẽ khung lúc tuyệt kỹ nổ 435–441 ms so với 435 ms lúc thường (máy thử không có card đồ họa) | Đạt | đo trực tiếp |
| 62 | Đấu máy, đánh đôi, hai người, tập luyện, đại hội 5 vòng, giảm chuyển động, 6 kiểu dữ liệu lưu hỏng hoặc lạ | Đạt | kiểm tra logic |
| 63 | Online trên bản mới: mới kiểm tra mở được bảng chơi online, chưa chạy lại trận hai máy | Chưa đủ | |
| 64 | Thiết kế lại hình của 16 nhân vật cũ, thêm 4 nhân vật mới: Chú Tễu, Gióng, Cuội, Nàng Ốc. Ảnh 01–36 và video là hình cũ | Đạt | 37, 38 |
| 65 | 20 tuyệt kỹ nổ trong trận, không lỗi; 4 nhân vật mới mặc cả áo đấu | Đạt | 40, kiểm tra logic |
| 66 | Màn cốt truyện thành bản đồ hành trình: chọn hồi thì người chơi chạy tới, hồi khóa báo lý do, dùng được bàn phím, 3 cỡ màn hình, giảm chuyển động | Đạt | 39 |
| 67 | Chạy lại 8 hồi, đấu máy, đánh đôi, hai người, tập luyện, đại hội, dữ liệu lưu hỏng | Đạt | kiểm tra logic |
| 68 | Thời gian vẽ khung 816 và 583 ms so với 826 và 581 ms bản trước; mở game lâu hơn khoảng 0,5 giây (máy thử không có card đồ họa) | Đạt | đo trực tiếp |
| 69 | 23 cây hiệu ứng (172 lớp) hợp lệ theo schema 4.3 | Đạt | kiểm bằng `jsonschema` |

## Phần dùng từ GameFactory-3A

[GameFactory-3A](https://github.com/OpenDCAI/GameFactory-3A) của OpenDCAI, giấy phép Apache-2.0. Game dùng định dạng cây hiệu ứng (schema 4.3) và làm theo tài liệu thiết kế nhân vật, cảm giác chơi, hiệu ứng của khung này. Bộ chạy hiệu ứng trên Three.js là mã viết riêng, vì khung này chỉ có bộ chạy cho Unreal, Unity và Godot. Chưa dùng phần sinh ảnh và mô hình 3D bằng AI.

Video: `video-tuyet-ky.mp4`. Video có 6 nhân vật: Tí, Phượng, Tiểu Hầu, Đạo Sĩ, Bếp Trưởng, Miêu Miêu. Tình huống trong video và ảnh 11, 17, 18 được dựng sẵn (đặt cầu và làm đầy khí) để quay trọn tuyệt kỹ.

Nhân vật chốn chùa là thiết kế riêng theo tinh thần truyện tranh võ hài, không sao chép nhân vật có bản quyền.

## Phần dùng từ Agent Sprite Forge

[Agent Sprite Forge](https://github.com/0x0funky/agent-sprite-forge) của 0x0funky, giấy phép MIT. Hình được vẽ bằng mã, không dùng AI sinh ảnh.

- Sprite: 14 chuỗi, 88 khung, dựng từ chính mô hình 3D trong game, qua `sheet_qc.py`, `build_animation_clips.py`, `export_engine.py`.
- Tranh bản đồ: SVG theo `codeart2d`, qua `svg_render.py lint` (pass) và `render --strict-qc` (pass).
- Cảnh báo còn lại của `sheet_qc.py` ở chuỗi chạy của Tí và Na: **warn** `identity_residual`, `phase_coverage`, `leg_alternation`, `torso_drift` (Tí 4.45, Na 3.05, ngưỡng 2.0). Chưa khai màu chân trước, chân sau cho công cụ nên phần đọc chân không chắc. Đã xem bằng mắt, hai chân đổi nhau bình thường.

## Chưa kiểm tra

- Độ mượt trên máy có card đồ họa và trên điện thoại thật.
- Trận online giữa hai máy trên bản thiết kế mới.
- Âm thanh (môi trường kiểm thử không có loa).
