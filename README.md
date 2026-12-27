# Reset Radar · Theo dõi hạn mức ChatGPT và Codex

[Tiếng Việt](https://kenthudoan.github.io/gpt-reset-radar/?lang=vi) · [English](https://kenthudoan.github.io/gpt-reset-radar/?lang=en) · [GitHub Actions](https://github.com/kenthudoan/gpt-reset-radar/actions/workflows/monitor.yml) · [Dự án gốc Visuals-AI](https://github.com/Visuals-AI/gpt-reset-radar)

Reset Radar tổng hợp thông báo công khai về việc đặt lại hạn mức ChatGPT và Codex mỗi 30 phút. Bạn có thể xem thời điểm dự kiến, tra cứu lịch sử và theo dõi tỷ lệ đặt lại hạn mức sau các sự kiện.

**Hệ thống chỉ theo dõi thông tin công khai.** Bạn không cần cung cấp tài khoản, khóa API hay mật khẩu. Reset Radar không đọc mức sử dụng cá nhân, thay đổi hạn mức hoặc đổi các lượt đặt lại đã tích lũy.

## Ngôn ngữ và thời gian

- Chọn **VI** hoặc **EN** ở đầu trang để đổi ngôn ngữ ngay, giữ nguyên tháng đang xem, bộ lọc, số bản tin đã mở và vị trí trên biểu đồ.
- Khi mở trang, hệ thống ưu tiên `?lang=vi` hoặc `?lang=en` trong liên kết, sau đó là lựa chọn đã lưu trên trình duyệt. Mặc định là tiếng Việt. Chỉ thao tác bấm nút mới thay đổi tùy chọn đã lưu. Khi trình duyệt chặn lưu trữ, bạn vẫn có thể dùng liên kết theo ngôn ngữ.
- Cả hai ngôn ngữ đều dùng giờ Việt Nam (UTC+7) và đồng hồ 24 giờ. Ví dụ, cùng một thời điểm hiển thị là **07:00 ngày 27/12/2026** và **07:00 on 27 Dec 2026**. Lịch, thời hạn và số liệu thống kê không thay đổi khi chuyển ngôn ngữ.
- Bản tiếng Anh hiển thị trích dẫn gốc. Bản tiếng Việt chỉ thêm phần diễn giải khi trích dẫn khớp với bản dịch đã đối chiếu. Tin chưa có bản dịch được ghi rõ là trích dẫn gốc bằng tiếng Anh.
- Ngôn ngữ email được cấu hình riêng bằng `RADAR_MAIL_LANG`. Nhật ký vận hành dùng tiếng Việt.
- Mốc dự kiến chỉ được tự động quy đổi khi bài đăng có thời điểm tương đối, giờ và múi giờ rõ ràng (PT, PST, PDT hoặc UTC). Thời hạn được trích xuất trước khi rút gọn nội dung hiển thị.
- Bảng theo dõi đánh dấu dữ liệu có thể cũ sau 90 phút và không trình bày thời hạn đã qua như một dự báo mới.

## Sử dụng bảng theo dõi

- Chọn mục ở thanh bên hoặc mở trình đơn trên điện thoại. Nút **Giao diện tối** lưu lựa chọn trên thiết bị nếu trình duyệt cho phép.
- Trong **Xu hướng**, chọn khoảng thời gian rồi di chuột, kéo hoặc dùng phím mũi tên trên biểu đồ để xem từng mốc. Mỗi giá trị luôn tính trên 7 ngày.
- Trong **Lịch đặt lại**, chọn ngày có tin rồi nhấn liên kết dưới lịch để xem kết quả. Chọn lại ngày đó hoặc nhấn **Bỏ lọc ngày** để trở về danh sách. Viền tím đánh dấu hôm nay theo giờ Việt Nam.
- Chọn một nhóm sự kiện để xem mốc thời gian, tiêu đề và nguồn dẫn. Các bản dịch trong `site/events-vi.js` chỉ áp dụng khi tiêu đề khớp hoàn toàn. Tiêu đề chưa có bản dịch được ghi rõ là bản gốc.

## Cập nhật và nhận thông báo

GitHub Actions thu thập dữ liệu vào phút **17 và 47 mỗi giờ**. Khi trang đang mở qua HTTP hoặc HTTPS, trình duyệt tự kiểm tra bản công bố mới mỗi **5 phút**. Đồng hồ bên cạnh lịch thu thập là thời gian dự kiến. Liên kết ở đó mở lần chạy tạo ra dữ liệu đang xem, nếu có. Trình duyệt có thể tạm dừng bộ đếm ở thẻ nền và kiểm tra bù khi quay lại.

- Chọn **chuông** để xem lịch sử, mở nguồn tin, đánh dấu từng thông báo đã đọc hoặc chọn **Đọc tất cả**. Lần đầu mở trang chỉ nạp lịch sử của 72 giờ gần nhất. Các lần sau, dấu đỏ cho biết số tin chưa đọc.
- **Thông báo trình duyệt** và **Âm thanh cảnh báo** mặc định tắt. Chỉ cấp quyền khi bạn muốn nhận thông báo trên thiết bị. Dùng **Thử thông báo** để kiểm tra cài đặt hiện tại. Một số trình duyệt cần bạn tương tác với trang trước khi phát âm thanh.
- Trang ghi nhận tin mới về kế hoạch, xác nhận hoàn tất và mức tần suất theo ngày đạt ngưỡng. Bản tin vừa xác nhận vừa thông báo đợt mới chỉ có một mục. Mỗi lần tải dữ liệu mới phát tối đa một cảnh báo. Các thẻ cùng trang chia sẻ trạng thái khi trình duyệt cho phép lưu trữ và dùng Web Locks để tránh phát đồng thời khi được hỗ trợ.
- Trình duyệt lưu tối đa 50 mục lịch sử, các tùy chọn và danh sách mã tin để chống trùng trong 72 giờ. Khi chặn lưu trữ, mỗi thẻ giữ dữ liệu riêng trong bộ nhớ. Khi đóng trang, thông báo trên trình duyệt ngừng hoạt động. Email tự động vẫn có thể gửi theo lịch nếu chủ dự án đã cấu hình SMTP.
- Nếu gặp lỗi mạng hoặc nhận được dữ liệu sai định dạng hay cũ hơn, trang tiếp tục hiển thị bản hợp lệ gần nhất. Nút tải lại kiểm tra ngay và giữ bộ lọc, tháng, khoảng biểu đồ cùng số bản tin đang xem.

## Đọc số liệu đúng cách

| Chỉ số | Cách tính |
| --- | --- |
| Tỷ lệ theo thông báo | Khi bản tin mới nhất có thông báo còn hiệu lực và chưa đủ 24 giờ, lấy tỷ lệ các thông báo lịch sử đã theo dõi đủ 24 giờ có bản tin hoàn tất trong 24 giờ sau đó. Cần ít nhất 5 thông báo. |
| Tần suất theo ngày | Khi không có thông báo còn hiệu lực, tính số ngày có tin xác nhận đặt lại hạn mức chia cho tối đa 60 ngày trọn vẹn gần nhất theo UTC+7. Cần ít nhất 14 ngày. |
| Xu hướng | Số ngày có tin hoàn tất trong cửa sổ 7 ngày tính đến mỗi mốc, hiển thị tối đa 90 ngày. Nhiều lần đặt lại hạn mức trong cùng ngày chỉ tính một ngày. |
| Lịch đặt lại | Phân nhóm theo ngày đăng tại Việt Nam. Một bản tin có thể xác nhận đợt trước đồng thời thông báo đợt tiếp theo. |
| Sự kiện | Mỗi sự kiện đã qua đủ 24 giờ được tính một lần nếu có tin hoàn tất sau sự kiện và trong vòng 24 giờ. Dưới 10 mẫu được đánh dấu là mẫu nhỏ. |

| Nhóm sự kiện | Mốc bắt đầu |
| --- | --- |
| Sự cố dịch vụ | Thời điểm giảm hiệu năng hoặc gián đoạn đầu tiên trong [lịch sử trạng thái OpenAI](https://status.openai.com/history), loại trùng theo ID. |
| Ngày lễ lớn | 00:00 tại Los Angeles: Tết Dương lịch, Quốc khánh Mỹ, Lễ Lao động Mỹ, Halloween, Lễ Tạ ơn Mỹ, Giáng sinh. |
| Phát hành mô hình | Thời điểm bài công bố trên [OpenAI News RSS](https://openai.com/news/rss.xml), theo quy tắc nhận diện tiêu đề phát hành GPT và thế hệ mô hình mới. |

Dữ liệu về các đợt đặt lại hạn mức chủ yếu từ [Retro AI Tracker](https://retroaitracker.com/resets/rss.xml), dẫn lại các bài đăng Codex. Không tính lượt đặt lại có thể tích lũy hoặc đổi riêng. Một bản tin hoàn tất có thể tương ứng nhiều thông báo hoặc sự kiện. Không cộng các tỷ lệ, không suy diễn quan hệ nhân quả, không dùng tỷ lệ lịch sử như xác suất chắc chắn cho tài khoản cá nhân. Tham khảo [giải thích về việc đặt lại hạn mức Codex của OpenAI](https://help.openai.com/en/articles/20001498-how-resets-work-in-codex).

## Triển khai trên GitHub Pages

1. Fork repository (nhánh mặc định `master`). Vào **Actions** và bật workflow nếu GitHub đang tắt workflow trên fork.
2. Mở **Settings → Pages → Build and deployment**, chọn **GitHub Actions**.
3. Vào **Actions → Theo dõi reset GPT → Run workflow**, chọn `send`. Nếu không cấu hình email riêng, GitHub Actions vẫn thu thập và xuất bản dữ liệu cho trang và dịch vụ đăng ký.
4. Nếu bạn dùng fork hoặc tên miền khác, đặt biến `RADAR_SITE_URL` thành URL bảng theo dõi của bạn để email dẫn đúng trang.

Chỉ thư mục `site/` được xuất bản. Không đặt mã truy cập, mật khẩu hoặc thông tin riêng tư ở đó. Phần ủng hộ dùng mã VietQR tĩnh cho tài khoản Techcombank **397983** của bản Việt Nam. Người ủng hộ tự nhập số tiền. Nếu tạo bản sao, hãy thay đồng thời thông tin trong `site/index.html` và mã `site/vietqr.png`, rồi quét để kiểm tra người nhận.

Lịch tự động dùng biểu thức `17,47 * * * *` với 48 lượt dự kiến mỗi ngày. GitHub Actions có thể chạy trễ. Push vào `master` cập nhật trang nhưng không gửi email.

| Chế độ chạy | Công dụng |
| --- | --- |
| `preview` | Xem bản tin khớp trong 72 giờ gần đây, không gửi và không xuất bản. |
| `test-mail` | Gửi một email kiểm tra. |
| `send` | Thu thập, xuất bản và gửi cảnh báo mới nếu email đã cấu hình. |
| `briefing` | Gửi lại bản tin 72 giờ qua theo yêu cầu, không thay đổi trạng thái chống trùng tự động. |
| `publish` | Cập nhật trang và cấu hình đăng ký, không kích hoạt gửi email. |

### Cho người dùng đăng ký nhận cảnh báo

Mở [hướng dẫn bật đăng ký và quản trị](subscriptions/README.md) để triển khai Cloudflare Worker, D1 và Gmail. Người dùng có thể chọn loại tin, tiếng Việt hoặc tiếng Anh, xác minh email và tự hủy. Danh sách nằm trong D1. GitHub Pages chỉ cần biến công khai `SUBSCRIPTIONS_URL`. Khi chưa đặt biến này, trang ẩn nút đăng ký.

### Email riêng cho chủ dự án (tùy chọn)

Các biến dưới đây thuộc luồng gửi trực tiếp của GitHub Actions. Dịch vụ đăng ký có cấu hình riêng trên Cloudflare và hoạt động cả khi bỏ trống các biến này. Không đưa danh sách người đăng ký vào `MAIL_TO`.

Vào **Settings → Secrets and variables → Actions → Secrets**. Không đưa thông tin xác thực vào mã nguồn. Chỉ cần xem bảng theo dõi thì bỏ qua bước này.

| Secret | Ý nghĩa |
| --- | --- |
| `SMTP_HOST` | Máy chủ SMTP, ví dụ smtp.gmail.com; với hộp thư 126 dùng smtp.126.com. |
| `SMTP_USER` | Địa chỉ email hoặc tên đăng nhập SMTP. |
| `SMTP_PASSWORD` | Mật khẩu ứng dụng/mã cấp quyền SMTP. |
| `MAIL_TO` | Địa chỉ nhận thông báo. |
| `SMTP_PORT` | Mặc định 465 (TLS); các cổng khác như 587 dùng STARTTLS. |
| `MAIL_FROM` | Tùy chọn; mặc định dùng SMTP_USER, cần là địa chỉ hợp lệ. |

Cần đủ bốn giá trị đầu để gửi email. Nếu hộp thư 126 không khớp SMTP_HOST, công cụ dùng máy chủ TLS 126 như thiết kế gốc. Với Gmail, sử dụng mật khẩu ứng dụng nếu tài khoản hỗ trợ; không dùng mật khẩu ChatGPT.

Sau khi thiết lập, hãy mở **Actions → Theo dõi reset GPT → Run workflow** trên nhánh `master`, chọn `test-mail` và kiểm tra hộp thư nhận. Thư thử không thay đổi lịch sử chống gửi trùng. Phần tóm tắt lần chạy chỉ liệt kê tên biến còn thiếu. Nếu chưa cấu hình cả bốn biến, lịch tự động vẫn xuất bản trang. Nếu chỉ điền một phần, hãy bổ sung các biến còn thiếu để tác vụ gửi thư hoạt động.

Bạn có thể đặt thêm các biến trong **Variables**.

- `X_ACCOUNTS`: danh sách tên tài khoản công khai, phân tách dấu phẩy, không kèm @. Mặc định OpenAI, OpenAIDevs, ChatGPTapp, sama, thsottiaux.
- `RADAR_SITE_URL` là đường dẫn bảng theo dõi trong email. Hệ thống tự thêm tham số ngôn ngữ vào đường dẫn.
- Để nhận email bằng tiếng Anh, vào **Settings → Secrets and variables → Actions → Variables → New repository variable**. Đặt tên `RADAR_MAIL_LANG` và giá trị `en`. Dùng `vi` hoặc bỏ trống để gửi tiếng Việt. Cấu hình này áp dụng cho toàn bộ người nhận và cả thư kiểm tra. Đổi ngôn ngữ không tạo thêm cảnh báo hoặc xóa lịch sử gửi.

### Quy tắc cảnh báo

Thông báo rõ ràng không phụ thuộc ngưỡng thống kê. Nếu không có thông báo còn hiệu lực, chỉ cảnh báo theo tần suất lịch sử khi số hiển thị đạt từ 70% và đủ mẫu. Tỷ lệ của từng nhóm sự kiện không tự kích hoạt email.

Khi nhận được tin xác nhận đã đặt lại hạn mức, hệ thống sẽ mở đợt theo dõi tiếp theo. Trạng thái chống gửi trùng lưu ở nhánh `monitor-state` (dấu vân tay thông báo và thời điểm gửi) thông qua `GITHUB_TOKEN`. Chỉ lưu sau khi máy chủ SMTP chấp nhận email; không xem chấp nhận SMTP là bảo đảm người nhận đã đọc. Nếu gửi thành công nhưng lưu trạng thái thất bại, lần chạy sau có thể gửi trùng. Lần đầu xem lại 72 giờ gần nhất. Không gửi email trên sự kiện push.

## Chạy và kiểm thử cục bộ

Dùng Python 3.10 trở lên. Bạn chỉ cần Node.js để kiểm thử bảng theo dõi. Trang web tĩnh có thể chạy trực tiếp mà không cần đóng gói.

```powershell
python -m pip install -r py/requirements.txt
python -m unittest discover -s py -v
node --check site/app.js
node --check site/shell.js
node --check site/i18n.js
node tests/dashboard.test.cjs
python -X utf8 py/monitor.py --site
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

Kiểm thử trình duyệt và giải mã VietQR là bước tùy chọn, chạy trên máy cục bộ. Trang tĩnh và tác vụ thu thập không cần cài các gói này.

```powershell
python -m pip install playwright pillow zxing-cpp
python -m playwright install chromium
python tests/ui.py --browser chromium
python tests/notifications.py
```

Có thể thay `chromium` bằng `firefox` hoặc `webkit` khi chạy `tests/ui.py`. Bài thử thông báo dùng Chromium với dữ liệu cục bộ, đồng hồ mô phỏng và quyền thông báo giả lập. Nếu thay tài khoản nhận ủng hộ, cập nhật cả dữ liệu đối chiếu trong `tests/ui.py`.

Mở http://127.0.0.1:8000/. Để xem trước email, chạy `python -X utf8 py/monitor.py`; các chế độ `--send`, `--briefing`, `--test-mail` cần biến môi trường SMTP. Chương trình không tự đọc .env. Trạng thái gửi cục bộ ở `.state/sent.json`.

| Đường dẫn | Chức năng |
| --- | --- |
| `py/monitor.py` | Thu thập RSS/Atom, nhận diện thông báo tiếng Anh, gửi email, chống trùng. |
| `py/dashboard.py` | Tạo snapshot, tính tỷ lệ theo ngày/24 giờ, giữ dữ liệu nguồn. |
| `py/events.py` | Thống kê sự cố, ngày lễ và phát hành mô hình. |
| `py/briefing.py`, `py/mail_i18n.py` | Dự báo, nội dung email HTML và văn bản thuần bằng tiếng Việt và tiếng Anh. |
| `site/updates.js`, `site/sync.js`, `site/alerts.js` | Kiểm tra bản cập nhật, hiển thị lịch thu thập và quản lý thông báo trên thiết bị. |
| `site/i18n.js`, `site/locales/` | Chuyển ngôn ngữ, định dạng số và ngày giờ, nội dung giao diện. Kiểm thử đối chiếu khóa và biến trong hai bộ bản dịch. |
| `py/localization.py`, `py/quotes_vi.json` | Múi giờ, định dạng và diễn giải tiếng Việt được đối chiếu với trích dẫn. |
| `py/test_*.py`, `tests/dashboard.test.cjs` | Kiểm thử Python và các chức năng chính của bảng theo dõi khi ngoại tuyến. |
| `site/` | Bảng theo dõi tĩnh, dữ liệu đã thu thập, biểu đồ và mã VietQR. |
| `.github/workflows/monitor.yml` | Lịch thu thập, kiểm thử, gửi thông báo và xuất bản Pages. |

## Nguồn dữ liệu và giới hạn

Ngoài Retro AI Tracker, hệ thống đọc [thông báo nhà phát triển](https://community.openai.com/c/announcements/6.rss), [Codex Changelog](https://developers.openai.com/codex/changelog/rss.xml), [OpenAI News](https://openai.com/news/rss.xml) và [OpenAI Status Atom](https://status.openai.com/history.atom). Không gọi X API trực tiếp. Bộ nhận diện xử lý nội dung tiếng Anh; thông báo chỉ nằm trong ảnh, diễn đạt gián tiếp hoặc bị nguồn lưu trữ bỏ sót có thể không được phát hiện. Có thể xem tên sự kiện và trích dẫn nguyên văn để kiểm chứng. Kho lưu trữ và bản tin phát hành xem lại tối đa 180 ngày tùy độ dài nguồn RSS. Khi kho lưu trữ bản tin lỗi, giữ trang đã xuất bản trước đó. Nút tải lại trang chỉ đọc snapshot đã xuất bản, không chạy tác vụ thu thập.

Dữ liệu đi kèm mã nguồn là dữ liệu lịch sử. Kiểm tra thời điểm cập nhật. Các đợt đặt lại hạn mức trên diện rộng không đảm bảo áp dụng cho mọi gói, mô hình và tài khoản.

## Ghi công

Phông chữ Inter được lưu cục bộ từ `@fontsource-variable/inter` 6.0.1, gồm bộ ký tự Latin và tiếng Việt. [Giấy phép SIL Open Font License 1.1](site/fonts/OFL.txt) áp dụng riêng cho phông chữ.

Dự án gốc: [Visuals-AI/gpt-reset-radar](https://github.com/Visuals-AI/gpt-reset-radar). Bản fork Việt hóa giữ nguyên cơ chế nhận diện, nguồn dẫn và ghi công. Ảnh minh họa trong `docs/dashboard.png` là ảnh lịch sử của phiên bản gốc, không đại diện giao diện tiếng Việt hiện tại. Repo gốc không có tệp LICENSE tại baseline đã fork; bản này không tự thêm hoặc tuyên bố giấy phép mới.
