# Bật đăng ký email cho Reset Radar

Người xem [Reset Radar](https://kenthudoan.github.io/gpt-reset-radar/) có thể đăng ký mà không cần tài khoản GitHub. Website gửi yêu cầu trực tiếp cho Worker. D1 trong tài khoản Cloudflare của bạn lưu danh sách. Worker dùng Gmail của bạn để gửi từng thư riêng dưới tên **Reset Radar**. Người nhận thấy địa chỉ Gmail này và có thể trả lời.

Chức năng mặc định tắt. Bạn cần một tài khoản Cloudflare, quyền quản lý kho GitHub và một tài khoản Gmail có thể tạo mật khẩu ứng dụng. Không cần cung cấp mật khẩu cho người hỗ trợ.

## 1. Chuẩn bị thông tin riêng

Bật [Xác minh 2 bước](https://myaccount.google.com/signinoptions/two-step-verification) cho tài khoản gửi. Mở [Mật khẩu ứng dụng Google](https://myaccount.google.com/apppasswords), tạo mục **Reset Radar Worker** và cất mã vào trình quản lý mật khẩu. Nếu không có tùy chọn này, xem [điều kiện của Google](https://support.google.com/accounts/answer/185833?hl=vi).

| Secret trên Cloudflare | Giá trị bạn nhập |
| --- | --- |
| `SMTP_USER` | Địa chỉ Gmail đầy đủ dùng để gửi thư và nhận thư thử. |
| `SMTP_PASSWORD` | Mật khẩu ứng dụng vừa tạo, bỏ khoảng trắng. Không nhập mật khẩu đăng nhập Google. |
| `ADMIN_KEY` | Khóa ngẫu nhiên riêng do trình quản lý mật khẩu tạo, ít nhất 32 ký tự. Dùng chữ và số, lưu lại để đăng nhập trang quản trị. |

Chỉ nhập ba giá trị này vào **Secrets của Worker**. Không ghi vào mã, file mẫu, biến công khai, tin nhắn hay ảnh chụp. Nếu từng cấu hình SMTP riêng trong Actions, hãy dùng mật khẩu ứng dụng riêng cho Worker để có thể thu hồi độc lập.

## 2. Triển khai Worker và D1

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/kenthudoan/gpt-reset-radar/tree/master/subscriptions)

1. Bấm nút trên, đăng nhập Cloudflare và kết nối GitHub khi được hỏi. Nếu cần, đăng ký tên miền phụ `workers.dev` của tài khoản. Chọn tên riêng cho kho mã mới, ví dụ `reset-radar-mail`. Ưu tiên kho riêng tư.
2. Giữ Worker `reset-radar-mail` và tạo D1 mới gắn với tên `DB`. Giữ `SITE_URL` trỏ tới website hiện tại, có dấu gạch chéo cuối. Mặc định `DAILY_LIMIT` là `200`.
3. Điền ba Secret ở bước 1. Kiểm tra **Deploy command** là `npm run deploy`. Lệnh này tạo bảng D1 bằng migration trước khi phát hành. Bấm **Deploy**.
4. Nếu chưa được hỏi về Secret, mở [Cloudflare](https://dash.cloudflare.com/) → **Workers & Pages → reset-radar-mail → Settings → Variables and Secrets**. Thêm từng giá trị với loại **Secret** và triển khai lại.
5. Sao chép địa chỉ HTTPS của Worker đang chạy, ví dụ `https://reset-radar-mail.ten-cua-ban.workers.dev`. Không dùng URL bản xem trước.

[Nút triển khai Cloudflare](https://developers.cloudflare.com/workers/platform/deploy-buttons/) tạo một bản sao của riêng thư mục này. Các thay đổi về sau trong kho chính cần được đồng bộ sang kho bản sao. Giữ nguyên liên kết D1 và các Secret khi cập nhật. Nếu muốn tự triển khai từ kho chính, dùng cách dòng lệnh ở cuối thay cho bước 2.

## 3. Kiểm tra trước khi mở cho người dùng

1. Thêm `/admin` sau URL Worker, mở trang và đăng nhập bằng `ADMIN_KEY`.
2. Bấm **Gửi thư thử cho chủ dự án**. Kiểm tra hộp thư của `SMTP_USER` và thư rác. Thư thử chỉ gửi tới chính địa chỉ này.
3. Sau khi thấy thư, bấm **Đã nhận thư thử · Bật đăng ký**. Nếu gửi lỗi, nút bật lần đầu vẫn bị khóa. Trang quản trị sẽ hiển thị URL cần sao chép.

## 4. Hiện nút trên GitHub Pages

1. Mở [Actions → Variables](https://github.com/kenthudoan/gpt-reset-radar/settings/variables/actions) của **kho chính**. Chọn **New repository variable**.
2. Đặt tên `SUBSCRIPTIONS_URL`. Dán nguyên URL Worker, bắt đầu bằng `https://` và kết thúc ở `.workers.dev`. Bỏ `/admin`, tham số và các loại khóa. Lưu biến.
3. Mở [Theo dõi reset GPT](https://github.com/kenthudoan/gpt-reset-radar/actions/workflows/monitor.yml) → **Run workflow**. Chọn nhánh `master`, chế độ `publish` và chạy. Chế độ này xuất bản trang và cấu hình mà không phát cảnh báo.
4. Khi bước **publish** thành công, tải lại [trang chính](https://kenthudoan.github.io/gpt-reset-radar/). Chọn **Cảnh báo qua email** từ menu hoặc biểu tượng chuông. Đăng ký bằng địa chỉ bạn kiểm soát, mở liên kết trong thư và bấm xác nhận. Kiểm tra bộ đếm **Đã xác minh** trong `/admin`.

Không cần nhập `MAIL_TO` cho người đăng ký. Luồng email riêng của chủ dự án qua Actions hoạt động độc lập. Nếu dùng cùng một hộp thư cho cả hai luồng, bạn có thể nhận hai cảnh báo.

## Cách vận hành

- Người nhận chọn tiếng Việt hoặc tiếng Anh và ít nhất một loại tin gồm thông báo đợt mới, xác nhận hoàn tất hoặc tần suất theo ngày từ 70%. Tần suất dùng số liệu lịch sử của dashboard khi có ít nhất 14 ngày mẫu và không còn thông báo đang hiệu lực. Đây là thống kê, không bảo đảm sắp có đợt đặt lại.
- Lịch GitHub Actions giữ nguyên hai lượt mỗi giờ. Worker kiểm tra `data.js` mỗi 5 phút. Chỉ xử lý bản tin hợp lệ dưới 90 phút từ lịch tự động hoặc lần chạy `send`. Bỏ qua push và `publish`. Lịch, nguồn tin và SMTP có thể chậm.
- Chỉ gửi sự kiện mới sau khi người nhận xác nhận hoặc đổi tùy chọn. Mỗi lượt xử lý tối đa 4 thư cảnh báo. Một sự kiện lỗi được thử tối đa 3 lần, cách nhau ít nhất 15 phút khi còn hiệu lực. Trạng thái chống trùng được lưu theo sự kiện và người nhận. Nếu Gmail nhận thư đúng lúc kết nối hoặc thao tác ghi D1 bị gián đoạn, vẫn có thể gửi trùng.
- Mặc định tối đa 200 lượt gửi qua Worker trong một cửa sổ 24 giờ, tính cả lỗi và thư thử. Thư xác minh và lấy lại liên kết dùng tối đa 66 lượt trong số đó. Đây là giới hạn của ứng dụng. Gmail và Cloudflare có giới hạn riêng. Cảnh báo quá hạn có thể bị bỏ qua khi danh sách lớn. Theo dõi mục thống kê trong `/admin`.
- Giới hạn yêu cầu đăng ký theo IP và email. Mỗi địa chỉ cách nhau ít nhất 5 phút và tối đa 4 yêu cầu gửi liên kết trong 24 giờ. Muốn thêm lớp chống bot, tạo [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) cho hostname `kenthudoan.github.io`. Đặt `TURNSTILE_SITE_KEY` làm biến của Worker và `TURNSTILE_SECRET` làm Secret. Dịch vụ yêu cầu đủ cả hai nếu bật tính năng này.

## Quyền riêng tư và quản trị

- GitHub lưu mã nguồn, dữ liệu công khai của dashboard và URL Worker. Form không gửi danh sách hoặc thông tin đăng ký cho GitHub Actions. D1 lưu địa chỉ ở dạng đọc được để gửi thư, lựa chọn, thời điểm và lịch sử gửi. Người có quyền quản trị dịch vụ hoặc D1 có thể đọc địa chỉ. Gmail xử lý địa chỉ và nội dung từng thư. Hạn chế quyền truy cập cả hai tài khoản.
- Người chưa xác nhận không nhận cảnh báo. Yêu cầu chưa xác nhận hết hạn sau 24 giờ kể từ lần đầu và được dọn theo lịch. Người đã xác nhận có thể nhập lại email để nhận liên kết quản lý mới. Chỉ nhập lại địa chỉ không làm thay đổi tùy chọn.
- Liên kết quản lý có hạn 30 ngày, liên kết hủy có hạn 90 ngày. Không chuyển tiếp thư chứa liên kết riêng. D1 chỉ lưu bản băm của mã liên kết. Mở liên kết trong thư chưa tự động xác nhận hoặc hủy. Các ứng dụng thư có hỗ trợ hủy một chạm có thể gửi yêu cầu hủy trực tiếp.
- Hủy đăng ký hoặc xóa từ `/admin` sẽ xóa địa chỉ, lựa chọn, liên kết và lịch sử gửi tương ứng khỏi các bảng đang sử dụng. Thư đã gửi, bản sao lưu của nhà cung cấp và bộ đếm chống lạm dụng có thời hạn riêng. Tránh ghi log URL hủy một chạm, nội dung yêu cầu, khóa hay danh sách.
- Trang `/admin` che địa chỉ khi hiển thị, cho phép tìm, xem, xóa và tạm dừng. Khóa quản trị nằm trong bộ nhớ của thẻ và phiên tự thoát sau 15 phút không gọi API quản trị. Nếu mất khóa, thay `ADMIN_KEY` trong Cloudflare và triển khai lại.
- Khi muốn dừng, bấm **Tạm dừng gửi và đăng ký** trước. Người nhận vẫn có thể hủy qua liên kết hợp lệ. Muốn ẩn nút trên trang, xóa biến `SUBSCRIPTIONS_URL` rồi chạy `publish`. Giữ Worker hoạt động để xử lý yêu cầu hủy.

## Xử lý sự cố

| Dấu hiệu | Kiểm tra |
| --- | --- |
| Không thấy nút đăng ký | Đặt đúng **Variables** trong kho chính. Kiểm tra URL, chạy `publish`, đợi Pages cập nhật rồi tải lại không dùng bộ nhớ đệm. |
| Không đăng nhập được | Kiểm tra đủ ba Secret, độ dài khóa, binding `DB` và kết quả chạy `npm run deploy`. |
| Lỗi gửi thử | Kiểm tra đúng Gmail, xác minh hai bước và mật khẩu ứng dụng. Kiểm tra cảnh báo tài khoản Google và kết nối TLS tới `smtp.gmail.com` cổng `465`. Không bật khi chưa nhận thư. |
| Người dùng không thấy thư | Kiểm tra thư rác, thời gian chờ 5 phút, địa chỉ gửi và giới hạn lượt gửi. Không dùng thư thử của Actions để kiểm tra Worker. |
| Đang đợi bản tin hợp lệ | Kiểm tra lịch GitHub, thời gian cập nhật, `SITE_URL` và Cron Trigger của Worker. Sau `publish` cần đợi lượt thu thập tự động tiếp theo. |

## Triển khai dòng lệnh nếu cần

Dùng Node.js 24 trong thư mục `subscriptions` của kho chính. Nếu đã có D1 cho dịch vụ, dùng đúng cơ sở dữ liệu đó và bỏ qua lệnh tạo mới.

```sh
npm ci
npm test
npx wrangler login
npx wrangler d1 create reset-radar-mail
```

Kiểm tra `wrangler.jsonc`. Bên trong phần tử có `"binding": "DB"`, thêm trường `"database_id"` với ID Cloudflare trả về nếu chưa có. Kiểm tra đúng tài khoản và tên cơ sở dữ liệu trước khi chạy migration.

```sh
npm run deploy
npx wrangler secret put SMTP_USER
npx wrangler secret put SMTP_PASSWORD
npx wrangler secret put ADMIN_KEY
```

Nhập giá trị riêng tại từng lời nhắc, sau đó làm tiếp bước 3 và 4. Để thử cục bộ, dùng cơ sở dữ liệu `--local` và `npm test`. Bộ kiểm thử dùng SMTP mô phỏng. Không dùng thông tin thật trong file mẫu.
