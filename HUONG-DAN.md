<p align="center">
  <img src="docs/vi/hero.svg" width="900" alt="Inbox blocks. Gmail của bạn, chia theo việc cần bạn làm. Những lá thư bay qua Pip, một phong bì vàng nhỏ có mặt, rồi rơi vào năm khối: People, Codes, Accounts, Updates và Noise.">
</p>

<p align="center">
  <a href="#cài-đặt"><img src="docs/vi/button-setup.svg" height="48" alt="Cài đặt"></a>&nbsp;
  <a href="https://chromewebstore.google.com/detail/inbox-blocks/djckknplmneihpgfdbgdepejgflemdhn"><img src="docs/vi/button-store.svg" height="48" alt="Chrome Web Store"></a>&nbsp;
  <a href="README.md"><img src="docs/vi/button-language.svg" height="48" alt="English"></a>
</p>

Mở Gmail là biết ngay thư nào cần đến bạn. Thư mới tự chia vào năm khối, ngay trên trang Gmail quen thuộc.

<p align="center">
  <img src="docs/vi/blocks.webp" width="900" alt="Năm khối. People: thư do người thật viết cho bạn. Codes: mã OTP, bấm là chép. Accounts: chỉ cảnh báo bảo mật thật. Updates: hóa đơn, bưu kiện, vé. Noise: quảng cáo và bản tin, chỉ đếm chứ không liệt kê từng thư.">
</p>

Trong Gmail trông như thế này (thư trong hình là thư bịa):

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screens-dark.webp">
    <img src="docs/screens.webp" width="900" alt="Trang Gmail hiện năm khối thay cho danh sách thư. Pip ngồi ở góc trên và tóm tắt: 3 thư từ người thật, 2 mã mới, 1 cảnh báo tài khoản.">
  </picture>
</p>

<p align="center">
  <img src="docs/vi/how.webp" width="900" alt="Thư của bạn không đi đâu cả. Gmail nhận thư mới, script của bạn cứ 5 phút chia thư một lần, các khối hiện trên máy tính và điện thoại. Tất cả nằm trong tài khoản Google và thiết bị của chính bạn, không qua máy chủ nào khác.">
</p>

Script chỉ gắn nhãn `Sorted/…` cho thư. Nó **không bao giờ xóa thư** và không tự gắn sao: sao là của bạn. Chi tiết ở [chính sách quyền riêng tư](PRIVACY.md) (tiếng Anh).

## Cài đặt

<p align="center">
  <img src="docs/vi/route.webp" width="900" alt="4 việc nhỏ, khoảng 10 phút, làm một lần. 1: tạo bản sao. 2: chạy, cho phép. 3: đăng cho mình. 4: thêm vào Chrome. Xong!">
</p>

Bạn cần một tài khoản Google và Chrome trên máy tính (Edge, Brave cũng được).

### 1. Tạo bản sao cho bạn

<p align="center">
  <img src="docs/vi/step1.webp" width="900" alt="Bước 1. Mở link project mẫu, bấm Tổng quan ở bên trái, rồi bấm Tạo bản sao ở góc phải trên. Từ đây bạn làm trong Bản sao của Inbox blocks, đó mới là bản của bạn.">
</p>

Người rủ bạn dùng sẽ gửi **link project mẫu**. Nhớ mở link bằng đúng tài khoản Gmail bạn muốn chia khối.

<details>
<summary><b>Không có link mẫu? Tự tạo bằng tay, thêm khoảng 5 phút</b></summary>

<br>

<p align="center">
  <img src="docs/vi/byhand.webp" width="900" alt="Bước 1 làm bằng tay. Mở script.google.com, bấm Dự án mới. Trong Cài đặt dự án, tick ô có chữ appsscript.json. Bấm dấu cộng rồi Tập lệnh để thêm Classifier và WebApp, bấm dấu cộng rồi HTML để thêm Phone. Chép từng file trên GitHub, dán đè vào rồi bấm Lưu.">
</p>

Đặt tên project là `Inbox blocks`. Đây là 5 file:

| Trong Apps Script | Chép từ GitHub |
|---|---|
| `appsscript.json`: có sẵn, xóa hết rồi dán | [appsscript.json](apps-script/appsscript.json) |
| `Mã.gs` (Code.gs): có sẵn, xóa hết rồi dán | [Code.gs](apps-script/Code.gs) |
| **+ → Tập lệnh**, đặt tên `Classifier` | [Classifier.gs](apps-script/Classifier.gs) |
| **+ → Tập lệnh**, đặt tên `WebApp` | [WebApp.gs](apps-script/WebApp.gs) |
| **+ → HTML**, đặt tên `Phone` | [Phone.html](apps-script/Phone.html) |

Trên GitHub, nút hai ô vuông ở phía trên đoạn code sẽ chép cả file.

</details>

### 2. Bấm Chạy, rồi cho phép

<p align="center">
  <img src="docs/vi/step2.webp" width="900" alt="Bước 2. Chọn setup, bấm Chạy. Bấm Xem lại quyền và chọn tài khoản của bạn. Ở trang cảnh báo, bấm Nâng cao rồi Đi tới (không an toàn). Tick Chọn tất cả, bấm Tiếp tục. Đợi dòng Setup done trong nhật ký.">
</p>

- **Cảnh báo đó là bình thường.** Bản sao này bạn vừa tạo xong nên Google chưa xem xét nó.
- **Nhớ tick hết các ô.** Thiếu một ô là script dừng và báo lỗi quyền. Nếu lỡ thiếu, chạy lại `setup` rồi tick **Chọn tất cả**.
- **"Đọc, soạn, gửi và xóa vĩnh viễn"** là cách Google gọi quyền dùng Gmail đầy đủ. Script cần quyền này để gắn nhãn. Nó không xóa thư nào, và chỉ gửi thư khi bạn bấm **Unsubscribe** mà nơi đó nhận hủy đăng ký qua email.
- **Nhật ký ghi "so far"?** Hộp thư của bạn nhiều thư. Phần còn lại tự chạy tiếp, cứ 5 phút một lần.

### 3. Đăng cho riêng mình

<p align="center">
  <img src="docs/vi/step3.webp" width="900" alt="Bước 3. Bấm Triển khai, chọn Tùy chọn triển khai mới. Bấm bánh răng, chọn Ứng dụng web. Để Chỉ mình tôi. Bấm Triển khai. Sao chép URL, dòng có đuôi /exec.">
</p>

Trang cuối có hai nút **Sao chép**. Lấy nút nằm dưới **Ứng dụng web**: link đó có đuôi `/exec`.

### 4. Đưa các khối vào Gmail

<p align="center">
  <a href="https://chromewebstore.google.com/detail/inbox-blocks/djckknplmneihpgfdbgdepejgflemdhn"><img src="docs/vi/step4.webp" width="900" alt="Bước 4. Trên Chrome Web Store bấm Thêm vào Chrome, rồi Thêm tiện ích. Bấm hình mảnh ghép, chọn Inbox blocks. Dán link của bạn, bấm Agree and connect. Tải lại Gmail. Xong!"></a>
</p>

Bắt đầu ở đây: **[Inbox blocks trên Chrome Web Store](https://chromewebstore.google.com/detail/inbox-blocks/djckknplmneihpgfdbgdepejgflemdhn)**

- **Chỉ muốn xem thử?** Bấm **Try it with sample mail** trong trang của extension, chưa cần script.
- **Có nhiều máy?** Đăng nhập Chrome cùng tài khoản và bật đồng bộ. Extension và link sẽ tự sang máy kia.

### Thêm: trên điện thoại

<p align="center">
  <img src="docs/vi/phone.webp" width="900" alt="Trên điện thoại. Trong trang cài đặt extension bấm Copy phone link. Mở link trên điện thoại bằng đúng tài khoản Google. Thêm vào màn hình chính.">
</p>

- **Android (Chrome):** ⋮ → **Thêm vào màn hình chính**.
- **iPhone (Safari):** Chia sẻ → **Thêm vào MH chính**.

## Dùng hằng ngày

<p align="center">
  <img src="docs/vi/day.webp" width="900" alt="Mã OTP hiện sẵn, bấm Copy là xong. Bấm vào Pip để nghe tóm tắt một dòng. Thư nằm sai khối thì bấm nút ba chấm rồi chọn khối đúng. Nhiều thư rác thì xem ai gửi nhiều nhất rồi chặn. Keep my inbox clean cho mã cũ và thư rác tự rời đi, không thư nào bị xóa. List view đưa danh sách cũ trở lại.">
</p>

<details>
<summary><b>Từng nút làm gì</b></summary>

<br>

- **Mở thư:** bấm vào thư như bình thường. Quay lại Hộp thư đến là thấy các khối.
- **Nút ↗ ở góc khối:** mở cả nhóm thư đó trong Gmail.
- **Chờ mã OTP:** bấm gửi mã ở trang khác rồi quay lại tab Gmail. Các khối tự kiểm tra lại 2 lần trong 40 giây sau đó, kể cả khi Gmail để thư mã ngoài tab Chính.
- **List view:** quay về danh sách Gmail gốc.
- **Chuyển khối:** rê chuột vào thư, bấm **⋮**, chọn People, Updates hoặc Noise. Thư gần đây của người gửi đó chuyển ngay, thư sau của họ cũng vào đó. Đổi nhãn `Sorted/…` trong Gmail cũng được: khoảng 5 phút sau script tự học.
- **Unsubscribe:** bấm rồi xác nhận một lần. Phần lớn chỉ cần vậy; vài nơi sẽ mở trang của họ để bạn bấm nốt.
- **Keep my inbox clean** (trong trang cài đặt extension): Noise rời hộp thư đến ngay, mã OTP sau 30 phút, Updates sau 3 ngày. People, Accounts và thư gắn sao luôn ở lại. Trước khi bật, trang này cho biết bao nhiêu thư sẽ rời đi.

</details>

## Gặp Pip

<p align="center">
  <img src="docs/vi/moods.svg" width="900" alt="Tám khuôn mặt của Pip: bình thường, có thư mới, đang cập nhật, cảnh báo tài khoản, đã chép mã, đã chuyển khối, có lỗi, bạn đi vắng.">
</p>

Pip ngồi ở góc trên các khối và phản ứng theo hộp thư. Chấm tròn ở góc Pip cho biết việc quan trọng nhất: đỏ là cảnh báo tài khoản, cam là mã mới, xanh là thư từ người thật.

Nếu máy bạn để chế độ giảm chuyển động, Pip chỉ chớp mắt và đổi nét mặt. Bật **Always animate** trong trang cài đặt để Pip nhảy nhót lại.

## Gặp trục trặc?

| Bạn thấy | Làm thế này |
|---|---|
| *Google chưa xác minh ứng dụng này* | Bình thường với script của chính bạn. Bấm **Nâng cao**, rồi **Đi tới … (không an toàn)** |
| Nhật ký báo lỗi quyền | Chạy lại `setup`, tick **Chọn tất cả** |
| *That is not a web app URL* | Trong Apps Script, mở **Triển khai → Quản lý các bản triển khai**, chép link dưới **Ứng dụng web**. Link đó có đuôi `/exec` |
| *Google needs your OK once* | Bấm **Open and allow** ngay bên cạnh |
| Gmail hiện hai bộ khối | Bản cũ cài bằng file zip vẫn còn. Gỡ nó trong `chrome://extensions`: thẻ có dấu tròn màu cam ở góc phong bì |
| Đã dán code mới mà không thấy gì đổi | [Đăng phiên bản mới](#cập-nhật): chưa đăng thì bản cũ vẫn chạy |

## Cập nhật

<p align="center">
  <img src="docs/vi/update.webp" width="900" alt="Cập nhật script. Dán file mới đè lên file cũ, bấm Lưu. Bấm Triển khai, chọn Quản lý các bản triển khai. Bấm bút chì, chọn Phiên bản mới, rồi Triển khai.">
</p>

Extension tự cập nhật. Script là của bạn nên bạn tự cập nhật: file mới nằm trong thư mục [`apps-script`](apps-script), không chắc file nào đổi thì dán lại cả 5. Bản mới có đổi luật chia thư thì thư trong 30 ngày gần nhất tự được chia lại; người gửi bạn đã tự chuyển vẫn giữ nguyên chỗ.

<details>
<summary><b>Trước đây cài extension bằng file zip? Chuyển sang bản Store một lần</b></summary>

<br>

1. Mở trang cài đặt của bản cũ, chép link trong ô **Web app URL**.
2. Cài bản Store như [bước 4](#4-đưa-các-khối-vào-gmail), dán link đó vào, đợi hiện *Connected*.
3. Mở `chrome://extensions`, gỡ bản cũ: thẻ có dấu tròn màu cam ở góc phong bì.

</details>

<details>
<summary><b>Từ bản 1.x lên 2.0: sáu bước, làm đúng thứ tự</b></summary>

<br>

1. Trong Apps Script, chạy hàm `uninstall`. Hàm này chỉ tắt hẹn giờ.
2. Dán đè **cả 5 file**, bấm **Lưu**.
3. Đăng phiên bản mới như hình trên.
4. Chạy hàm `setup` một lần. Nếu Google hỏi quyền lại thì tick **Chọn tất cả** rồi tiếp tục: script giờ cần mở link hủy đăng ký.

   Nhãn tự đổi: `Sorted/Security` thành `Sorted/Accounts`, `Sorted/Updates` thành `Sorted/Noise`; Applications, Money, Shopping, Google, Job alerts gộp vào People, Updates và Noise. Sau đó hộp thư đến và 60 ngày gần nhất được chia lại theo luật mới, thư mới nhất trước, mất khoảng nửa tiếng.

   Những gì bản 1.x tự học không được giữ lại, vì nó có thể nhầm nhãn do chính nó gắn là do bạn chuyển. Người gửi nào bạn từng tự chuyển thì chuyển lại một lần bằng **⋮**.
5. Chuyển extension sang bản Store như trên, rồi tải lại Gmail.
6. Trong trang cài đặt extension, **Remove stars** gỡ các sao bản cũ đã tự gắn. Sao bạn tự gắn vẫn giữ nguyên.

</details>

## Chia sẻ cho bạn bè

<p align="center">
  <img src="docs/vi/share.webp" width="900" alt="Chia sẻ cho bạn bè. Tạo bản sao project, đặt tên Inbox blocks. Bấm Chia sẻ, chọn Bất kỳ ai có đường liên kết, Người xem. Gửi link đi. Đừng chạy setup trong bản mẫu, để nó luôn sạch.">
</p>

- **Kiểm tra bản mẫu có trống không.** Trong bản mẫu, mở ⚙ **Cài đặt dự án**, xem mục **Thuộc tính của tập lệnh**. Bản sao mới tạo thì ở đó chỉ có một nút. Có dòng nào thì xóa hết: đó là dữ liệu từ hộp thư của bạn.
- **Chỉ gửi link cho người quen.** Ai mở link cũng xem được tên và email Google của bạn.
- **Có bản mới?** Dán file mới vào cả bản mẫu. Bạn bè đã cài thì tự cập nhật bản của họ.

Tin nhắn mẫu, thay link của bạn vào là gửi được:

```
Gmail của mình giờ tự chia thành 5 khối: thư từ người thật, mã OTP, bảo mật, hóa đơn, thư rác.
Bạn cài thử nhé, khoảng 10 phút, cứ làm theo hình ở đây: https://github.com/VinhDac/Gmail-sorter/blob/main/HUONG-DAN.md
Tới bước 1 thì mở link mẫu này: <link project mẫu>
```

## Dừng hoặc gỡ

- **Tắt các khối:** gỡ extension trong `chrome://extensions`.
- **Tắt chia thư:** trong Apps Script, chạy hàm `uninstall`.
- **Gỡ sạch:** xóa các nhãn `Sorted/…` trong Gmail, rồi xóa project script. Thư vẫn còn, chỉ mất nhãn.

<br>

<sub>Gmail là nhãn hiệu của Google LLC. Dự án này không do Google làm ra hay bảo trợ.</sub>
