# Reset Radar · Theo dõi đặt lại hạn mức GPT

[Trang theo dõi](https://kenthudoan.github.io/gpt-reset-radar/) · [Tác vụ thu thập](https://github.com/kenthudoan/gpt-reset-radar/actions/workflows/monitor.yml) · [Dự án gốc](https://github.com/Visuals-AI/gpt-reset-radar)

Reset Radar kiểm tra thông báo công khai về việc đặt lại hạn mức ChatGPT và Codex mỗi 3 giờ. Bạn có thể xem thời điểm dự kiến tiếp theo, tra cứu bài đăng theo lịch và đối chiếu tỷ lệ có ghi nhận đặt lại hạn mức trong 24 giờ sau sự cố dịch vụ, ngày lễ lớn hoặc ra mắt mô hình.

Trang web không yêu cầu đăng nhập. Khi tự triển khai, bạn có thể nhận thông báo qua SMTP. Dự án không đọc mức sử dụng cá nhân, thao tác tài khoản hay đổi lượt đặt lại hạn mức.

Giao diện, email và nhật ký thu thập dùng tiếng Việt. **Mọi thời điểm hiển thị và ngày thống kê dùng giờ Việt Nam (UTC+7)**; dữ liệu nguồn vẫn giữ thời điểm tuyệt đối ban đầu. Tên bài đăng/sự cố và trích dẫn tiếng Anh từ nguồn được giữ nguyên để đối chiếu, không phải bản dịch tự động.

## Cách đọc dữ liệu

- **Tỷ lệ đặt lại tham khảo:** khi thông báo trước mới nhất còn hiệu lực và chưa đủ 24 giờ từ lúc đăng, hiển thị tỷ lệ thông báo lịch sử có ghi nhận hoàn tất trong 24 giờ. Cần tối thiểu 5 thông báo đã quan sát đủ 24 giờ. Nếu không, hiển thị tỷ lệ ngày có ghi nhận hoàn tất trong tối đa 60 ngày trọn vẹn gần nhất theo giờ Việt Nam, tối thiểu 14 ngày.
- **Xu hướng đặt lại:** mỗi điểm là số ngày có ghi nhận hoàn tất trong 7 ngày tính đến ngày đó. Một ngày có nhiều lần đặt lại vẫn chỉ tính một ngày. Hiển thị tối đa 90 ngày; dùng thanh trượt hoặc phím mũi tên để xem.
- **Lịch đặt lại hạn mức:** chọn ngày có dấu để lọc bảng tin theo thời điểm đăng. Một bài đăng có thể xác nhận đợt trước đồng thời thông báo đợt sau.
- **Thống kê sự kiện:** chọn Xem chi tiết để đối chiếu thời điểm, nguồn và ghi nhận hoàn tất đầu tiên. Mỗi sự kiện tối đa một lần có ghi nhận. Sự kiện chưa đủ 24 giờ không tính vào mẫu số; dưới 10 mẫu được ghi là ít mẫu.
- **Nguồn dữ liệu:** xem kết quả thu thập từng kênh. Nút tải lại chỉ tải bản dữ liệu đã xuất bản, không thu thập trực tiếp. Muốn thu thập thủ công, chạy workflow trong Actions.

| Sự kiện | Mốc bắt đầu |
| --- | --- |
| Sự cố dịch vụ | Mốc suy giảm hiệu năng hoặc gián đoạn đầu tiên trong [lịch sử sự cố OpenAI](https://status.openai.com/history). Bao gồm mọi dịch vụ; loại trùng theo ID. |
| Ngày lễ lớn | 00:00 giờ địa phương Los Angeles: Tết Dương lịch, Quốc khánh Hoa Kỳ, Lễ Lao động Hoa Kỳ, Halloween, Lễ Tạ ơn Hoa Kỳ và Giáng sinh. |
| Ra mắt phiên bản lớn | Thời điểm đăng [tin tức OpenAI](https://openai.com/news/rss.xml). Khớp tiêu đề tiếng Anh Introducing GPT kèm số phiên bản hoặc thông báo ra mắt thế hệ GPT mới, kể cả biến thể. |

Thống kê dựa trên ghi nhận Codex do [Retro AI Tracker](https://retroaitracker.com/resets/rss.xml) dẫn lại, không tính lượt đặt lại có thể tích lũy để đổi sau. Chỉ tính sự kiện trong phạm vi lưu trữ. Các khoảng thời gian có thể chồng lấp và một thông báo hoàn tất có thể tương ứng nhiều sự kiện; không cộng các tỷ lệ với nhau. Bài đăng có thể chậm hoặc thiếu. Tỷ lệ lịch sử không chứng minh nhân quả và không bảo đảm tài khoản cá nhân được đặt lại hạn mức. Tham khảo [hướng dẫn đặt lại hạn mức Codex của OpenAI](https://help.openai.com/en/articles/20001498-how-resets-work-in-codex).

## Tự triển khai

1. Fork kho mã và bật GitHub Actions. Trong **Settings → Pages → Build and deployment**, chọn **GitHub Actions**.
2. Nhánh mặc định là `master`. Nếu đổi nhánh, đồng bộ điều kiện push trong [workflow](.github/workflows/monitor.yml). Hai ảnh QR trong `site/` thuộc tác giả gốc; chỉ thay khi có mã ủng hộ hợp lệ của bạn. Kiểm tra URL Pages thực tế trong Settings nếu triển khai ở kho khác.
3. Vào **Actions → Theo dõi đặt lại hạn mức GPT → Run workflow**, chọn `send`. Nếu chưa cấu hình email, tác vụ chỉ thu thập và xuất bản web. Chỉ xuất bản thư mục `site/`; không lưu khóa hoặc dữ liệu riêng tư ở đó.

Workflow chạy lúc 00:17, 03:17, 06:17, 09:17, 12:17, 15:17, 18:17, 21:17 theo giờ Việt Nam; có thể chậm do hàng đợi. Mỗi lần tự động và lần chạy thủ công `send` sẽ thử xuất bản dữ liệu mới. Push lên `master` cập nhật web nhưng không gửi email.

| Chế độ | Chức năng |
| --- | --- |
| preview | Xem trước các thông báo khớp trong 72 giờ gần nhất; không gửi email, không xuất bản. |
| test-mail | Chỉ gửi một email kiểm tra. |
| send | Thu thập, xuất bản và gửi email nếu đã cấu hình và có thông báo mới. |
| briefing | Gửi lại bản tin 72 giờ gần nhất, bỏ qua lịch sử gửi và không thay đổi trạng thái loại trùng tự động. |

**Quy tắc thông báo tự động:** thông báo trước rõ ràng không phụ thuộc ngưỡng tỷ lệ. Khi không có thông báo trước còn hiệu lực, tỷ lệ chính dùng tối đa 60 ngày trọn vẹn, tối thiểu 14 ngày. Đạt **70% (bao gồm 70%)** thì gửi cảnh báo tỷ lệ, ghi rõ chưa có thời điểm cụ thể. Thống kê sự cố, ngày lễ và ra mắt phiên bản không tự kích hoạt cảnh báo.

Mỗi ghi nhận hoàn tất khép lại một đợt và mở đợt tiếp theo. Trong cùng một đợt, tỷ lệ dao động, thông báo sau đó và cập nhật từ nhiều nguồn không tạo thông báo tự động trùng. Chỉ lưu lịch sử sau khi SMTP tiếp nhận email; chế độ `briefing` vẫn cho phép gửi lại.

Email có HTML nền tối và bản văn bản thuần, gồm thời điểm dự kiến, tỷ lệ tham khảo, cỡ mẫu và bài đăng gốc. Chỉ tự quy đổi sang giờ Việt Nam khi nguồn có ngày tương đối, giờ và múi giờ rõ ràng (PT, PST, PDT, UTC). Khi mốc chưa rõ, hãy đối chiếu bài đăng gốc.

## Cấu hình tùy chọn

Vào **Settings → Secrets and variables → Actions → Secrets** để thêm Repository secrets. Không cần cấu hình nếu chỉ xem nguồn công khai. Để bật email, điền đủ bốn mục đầu.

| Secret | Chức năng |
| --- | --- |
| SMTP_HOST | Máy chủ gửi. Hộp thư 126 dùng smtp.126.com; nếu không khớp, hệ thống tự dùng smtp.126.com cổng 465. |
| SMTP_USER | Tên đăng nhập SMTP, thường là địa chỉ email đầy đủ. |
| SMTP_PASSWORD | Mã xác thực SMTP hoặc mật khẩu ứng dụng. |
| MAIL_TO | Địa chỉ nhận email. |
| SMTP_PORT | Mặc định 465 dùng TLS; cổng khác như 587 dùng STARTTLS. |
| MAIL_FROM | Mặc định SMTP_USER; nếu tên đăng nhập không phải email, nhập địa chỉ gửi hợp lệ. |

Mặc định theo dõi OpenAI, OpenAIDevs, ChatGPTapp, sama, thsottiaux. Có thể thêm biến `X_ACCOUNTS` trong Variables, phân cách bằng dấu phẩy, không có @. Chỉ đối chiếu tài khoản từ kho công khai, không truy vấn trực tiếp X API. Trang hiển thị trích dẫn và liên kết gốc.

Lần gửi đầu tiên xem lại 72 giờ. Workflow sử dụng quyền `contents: write` của GITHUB_TOKEN để lưu dấu vân tay và thời điểm gửi trên nhánh `monitor-state`. Cho phép bot push lên nhánh này. Nếu SMTP thất bại, không đánh dấu đã gửi; nếu gửi thành công nhưng lưu trạng thái thất bại, lần sau có thể gửi lại.

## Phát triển cục bộ

Dùng Python 3.10 trở lên, chạy tại thư mục gốc. Web là HTML, CSS và JavaScript tĩnh, không cần công cụ build frontend.

```powershell
python -m pip install -r py/requirements.txt
python -m unittest discover -s py -v
python -X utf8 py/monitor.py --site
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

Mở [bảng tin cục bộ](http://127.0.0.1:8000/). Để xem trước email, chạy `python -X utf8 py/monitor.py`. Đặt biến môi trường trước khi dùng `--test-mail` hoặc `--send`; chương trình không tự đọc .env. Lịch sử loại trùng cục bộ nằm tại `.state/sent.json`.

| Đường dẫn | Nội dung |
| --- | --- |
| [py/](py/) | Thu thập, nhận diện, thống kê, email, thiết lập ngôn ngữ/múi giờ, kiểm thử và phụ thuộc Python. |
| [site/](site/) | Bảng tin, biểu đồ, ảnh QR ủng hộ tác giả gốc và dữ liệu data.js. |
| [.github/workflows/monitor.yml](.github/workflows/monitor.yml) | Lịch chạy, kiểm thử, gửi email và triển khai Pages. |

### Giới hạn dữ liệu

Ngoài các nguồn trên, hệ thống kiểm tra [thông báo nhà phát triển](https://community.openai.com/c/announcements/6.rss), [nhật ký cập nhật](https://developers.openai.com/codex/changelog/rss.xml) và [trạng thái dịch vụ](https://status.openai.com/history.atom). Bộ lọc vẫn nhận diện nguyên văn tiếng Anh. Sự cố, ngày lễ hoặc ra mắt phiên bản đơn thuần không kích hoạt cảnh báo đặt lại. Thông báo dạng ảnh, hàm ý hoặc chỉ xuất hiện trong nội dung bài có thể bị bỏ sót.

Web được tạo lại từ nguồn hiện có sau mỗi lần thu thập. Kho lịch sử đặt lại và thông báo ra mắt được xem lại tối đa 180 ngày, tùy độ dài nguồn. Khi nguồn gặp lỗi, xem nhật ký Actions. Khi kho đặt lại không khả dụng, giữ trang đã xuất bản gần nhất.

Dự án gốc: [Visuals-AI/gpt-reset-radar](https://github.com/Visuals-AI/gpt-reset-radar). [Ảnh giao diện gốc (tiếng Trung)](docs/dashboard.png) chỉ mang tính minh họa lịch sử.
