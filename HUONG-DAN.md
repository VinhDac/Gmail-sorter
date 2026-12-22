# Inbox blocks: hướng dẫn tiếng Việt

Mở Gmail trên máy tính, trang chính được chia theo việc bạn cần làm:

| Khối | Nội dung |
|---|---|
| **People** | Thư do người thật viết: trả lời, nhà tuyển dụng, mời phỏng vấn, bài test, offer |
| **Codes** | Mã OTP, hiện sẵn số để bấm **Copy** |
| **Accounts** | Cảnh báo bảo mật thật: đăng nhập lạ, đổi mật khẩu, app xin quyền |
| **Updates** | Hóa đơn, đơn hàng, vé, giao hàng, sao kê, thư tự động "đã nhận hồ sơ" hay "rất tiếc" |
| **Noise** | Quảng cáo, bản tin, job alert, mạng xã hội. Không liệt kê từng thư, chỉ hiện ai gửi nhiều nhất, kèm nút **Unsubscribe** |

Góc trên có **Pip**, một phong bì nhỏ có mặt, phản ứng theo hộp thư của bạn.

Mọi thứ chạy trong tài khoản Google của chính bạn, không đi qua máy chủ của ai. Script đọc phần đầu và đoạn xem trước của thư; nếu đoạn xem trước của thư mã không có mã thì nó mở thư đó để lấy. Script **không bao giờ xóa thư** và không tự gắn sao: sao là của bạn. Chi tiết: [PRIVACY.md](PRIVACY.md).

---

## Cài đặt (khoảng 10 phút, máy tính dùng Chrome)

Người chia sẻ sẽ gửi bạn **link project mẫu**. Nếu không có link đó, xem mục *Cài không cần project mẫu* ở cuối trang.

### 1. Tạo bản script của riêng bạn
1. Mở link project mẫu, đăng nhập **đúng tài khoản Gmail bạn muốn chia khối**.
2. Bấm biểu tượng ⓘ **Tổng quan** (Overview) ở thanh trái → **Tạo bản sao** (Make a copy) ở góc phải trên.

   Từ đây bạn làm trên bản sao của mình. Bản sao chạy trong tài khoản của bạn; người chia sẻ không thấy được thư của bạn.
3. Trong bản sao, chọn hàm **`setup`** ở thanh trên cùng → bấm **Chạy** (Run).
4. Google hỏi quyền → chọn tài khoản.
   - Màn hình *"Google hasn't verified this app"* hiện ra là **bình thường**, vì đây là script do chính bạn vừa tạo, không phải app của công ty nào.
   - Bấm **Advanced** (Nâng cao) → **Go to … (unsafe)** → **Allow** (Cho phép).
5. Thấy dòng `Setup done…` ở khung nhật ký bên dưới là xong.

   Nếu hộp thư nhiều, dòng đó sẽ báo *"so far"*: phần còn lại tự chạy tiếp 5 phút một lần, bạn không cần làm gì thêm.

### 2. Mở cổng cho extension
1. Bấm **Triển khai** (Deploy) → **Tùy chọn triển khai mới** (New deployment) → ⚙️ → **Ứng dụng web** (Web app).
2. Chọn **Thực thi với tư cách: Tôi** (Execute as: Me) và **Ai có quyền truy cập: Chỉ mình tôi** (Only myself).
3. Bấm **Triển khai**, rồi **Sao chép** link *URL ứng dụng web* (kết thúc bằng `/exec`).

### 3. Cài extension vào Chrome
1. Mở [Inbox blocks trên Chrome Web Store](https://chromewebstore.google.com/detail/inbox-blocks/djckknplmneihpgfdbgdepejgflemdhn) → **Thêm vào Chrome** (Add to Chrome) → **Thêm tiện ích** (Add extension).
2. Bấm 🧩 ở góc phải trên của Chrome → **Inbox blocks**. Trong trang cài đặt:
   - Dán link vào ô **Web app URL** → **Agree and connect**. Muốn xem thử trước thì bấm **Try it with sample mail**.
   - Thấy dòng xanh *Connected* là được.
3. Tải lại Gmail.

**Dùng nhiều máy:** đăng nhập Chrome cùng tài khoản và bật đồng bộ, extension và link sẽ tự sang máy kia.

**Tùy chọn trong trang cài đặt:**
- **Keep my inbox clean:** Noise rời inbox ngay, mã OTP sau 30 phút, Updates sau 3 ngày. People, Accounts và thư gắn sao luôn ở lại. Không thư nào bị xóa. Trước khi bật, trang này cho biết bao nhiêu thư sẽ rời inbox.
- **Always animate:** bật hiệu ứng ngay cả khi máy đang để chế độ giảm chuyển động.

### 4. Trên điện thoại (không bắt buộc)
1. Trong trang cài đặt extension, bấm **Copy phone link** rồi gửi link sang điện thoại.
2. Mở link bằng Chrome (Android) hoặc Safari (iPhone), đang đăng nhập đúng tài khoản Google.
3. Lưu ra màn hình chính:
   - Android: **⋮ → Thêm vào màn hình chính**.
   - iPhone: **Chia sẻ → Thêm vào MH chính**.

---

## Dùng hằng ngày
- **Bấm một thư** để mở như bình thường. Quay lại Inbox là thấy các khối.
- **Nút ↗ ở góc khối:** mở cả nhóm thư đó trong Gmail.
- **List view:** quay về danh sách Gmail gốc.
- **Bấm vào Pip:** nghe tóm tắt một dòng.
- **Chờ mã OTP:** bấm gửi mã ở trang khác rồi quay lại tab Gmail. Các khối tự kiểm tra lại 2 lần trong 40 giây sau đó, kể cả khi Gmail để thư mã ngoài tab Primary.
- **Thư xếp sai khối:** rê chuột vào thư → bấm **⋮** → chọn People, Updates hoặc Noise. Thư gần đây của người gửi đó chuyển ngay, thư sau của họ cũng vào đó. Chuyển nhãn `Sorted/…` trong Gmail cũng được: khoảng 5 phút sau script tự học.
- **Bớt thư rác:** dải Noise ở cuối liệt kê ai gửi nhiều nhất tuần này. Bấm **Unsubscribe** rồi xác nhận. Phần lớn chỉ cần một lần bấm; vài nơi sẽ mở trang của họ để bạn bấm nốt.

## Dừng hoặc gỡ
- **Tắt các khối:** gỡ extension trong `chrome://extensions`.
- **Tắt phân loại:** trong Apps Script, chạy hàm `uninstall`.
- **Gỡ sạch:** xóa các nhãn `Sorted/…` trong Gmail. Thư vẫn còn, chỉ mất nhãn.

---

## Dành cho người chia sẻ: tạo project mẫu
Chỉ làm một lần.

1. Vào <https://script.google.com> → **New project**, đặt tên `Inbox blocks (template)`.
2. Vào ⚙️ **Project Settings** → tích **Show "appsscript.json" manifest file in editor**.
3. Dán 5 file từ thư mục [apps-script](apps-script):
   - `appsscript.json` và `Mã.gs` (Code.gs): có sẵn, xóa hết rồi dán.
   - **+ → Script** `Classifier`, **+ → Script** `WebApp`, **+ → HTML** `Phone`.

   Bấm **Lưu**.
4. **Không chạy `setup` trong project này.** Như vậy project mẫu không dính dữ liệu hay luật đã học từ hộp thư của bạn.
5. Bấm **Chia sẻ** (biểu tượng người có dấu +) → *Quyền truy cập chung*: **Bất kỳ ai có đường liên kết** → vai trò **Người xem** → **Sao chép đường liên kết**.
6. Gửi link đó cho bạn bè, kèm link tới trang này.

**Lưu ý:**
- Người mở link sẽ thấy tên tài khoản Google của bạn là chủ project. Vì vậy chỉ gửi link riêng cho bạn bè, đừng đăng công khai.
- Khi có bản mới, dán lại các file vào project mẫu. Bạn bè đã cài thì tự dán file mới vào bản sao của họ, rồi đăng phiên bản mới cho Web app (mục dưới).

## Cập nhật lên bản mới
1. Dán đè các file đã đổi vào project Apps Script của bạn → **Lưu**.
2. **Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản: Phiên bản mới → Triển khai.** Link giữ nguyên.

   Nếu bỏ bước này, Web app vẫn chạy code cũ.

   Bản mới có đổi luật xếp thư thì thư trong 30 ngày gần nhất tự được xếp lại. Người gửi bạn đã tự chuyển vẫn giữ nguyên chỗ.
3. **Extension:** bản cài từ Chrome Web Store tự cập nhật, bạn không phải làm gì.

   Nếu trước đây bạn cài bằng file zip thì chuyển sang bản Store một lần:
   - Mở trang cài đặt của bản cũ, chép link trong ô **Web app URL**.
   - Cài bản Store như mục 3 ở trên, dán link đó vào, đợi hiện *Connected*.
   - Mở `chrome://extensions`, gỡ bản cũ: thẻ có dấu tròn màu cam ở góc phong bì.

### Từ bản 1.x lên 2.0
Làm đúng thứ tự, để bản cũ không chạy lẫn với nhãn mới.
1. Trong Apps Script, chạy hàm **`uninstall`**. Hàm này chỉ tắt hẹn giờ.
2. Dán đè **cả 5 file** → **Lưu**.
3. Đăng phiên bản mới cho Web app như bước 2 ở trên.
4. Chạy hàm **`setup`** một lần. Nếu Google hỏi quyền lại thì cho phép: script giờ cần mở link hủy đăng ký.

   Nhãn tự đổi: `Sorted/Security` thành `Sorted/Accounts`, `Sorted/Updates` thành `Sorted/Noise`; Applications, Money, Shopping, Google, Job alerts gộp vào People, Updates và Noise. Sau đó inbox và 60 ngày gần nhất được xếp lại theo luật mới, thư mới nhất trước, mất khoảng nửa tiếng.

   Những gì bản 1.x tự học không được giữ lại, vì nó có thể nhầm nhãn do chính nó gắn là do bạn chuyển. Người gửi nào bạn từng tự chuyển thì chuyển lại một lần bằng **⋮**.
5. Chuyển extension sang bản Store như trên, rồi tải lại Gmail.
6. Trong trang cài đặt extension: **Remove stars** gỡ các sao bản cũ đã tự gắn. Sao bạn tự gắn vẫn giữ nguyên.

## Cài không cần project mẫu
Làm như mục 1, nhưng thay vì tạo bản sao, bạn tự tạo project và dán 5 file như phần *Dành cho người chia sẻ* (bước 1–3). Sau đó chạy `setup` ngay trong project đó và làm tiếp mục 2, 3.
