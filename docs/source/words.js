// Every word in the pictures, in both languages. Names of the app's own buttons stay in English.
const WORDS = {
  en: {
    hero: { tag: ['Your Gmail, sorted by', 'what needs you.'], buttons: ['Set it up', 'Chrome Web Store', 'Tiếng Việt'] },

    blocks: {
      people: 'Mail a person wrote to you',
      codes: 'One-time codes, ready to copy',
      account: 'Real security alerts only',
      updates: 'Receipts, parcels, tickets',
      noise: 'Promotions and newsletters: counted, not listed'
    },

    how: {
      title: 'Your mail never leaves home',
      zone: 'Your Google account and your own devices',
      gmail: ['Gmail', 'new mail arrives'],
      script: ['Your script', 'sorts it every 5 minutes'],
      home: ['Your blocks', 'on your computer and phone'],
      none: 'No other server',
      noneSub: 'Nobody else can look in.'
    },

    route: {
      title: 'Four small jobs, about 10 minutes, once',
      stops: [['Get your copy', '2 min'], ['Run and allow', '3 min'], ['Publish for you', '2 min'], ['Add to Chrome', '2 min']],
      end: 'Done!'
    },

    ui: {
      template: 'Inbox blocks', mine: 'Copy of Inbox blocks', overview: 'Overview',
      deploy: 'Deploy', run: 'Run', debug: 'Debug', log: 'Execution log', details: 'Project details',
      need: 'Authorization required', needSub: 'This project needs your permission to access your data.', review: 'Review permissions', cancel: 'Cancel',
      unverified: "Google hasn't verified this app", advanced: 'Advanced', safety: 'Back to safety', goto: 'Go to Copy of Inbox blocks (unsafe)',
      wants: 'Select what <b>Copy of Inbox blocks</b> can access', all: 'Select all', p1: 'Read, compose, send and permanently delete all your email from Gmail', p2: 'Connect to an external service', p3: 'Run when you are not present', next: 'Continue',
      newDep: 'New deployment', manageDep: 'Manage deployments', testDep: 'Test deployments', type: 'Select type', webapp: 'Web app', api: 'API executable', addon: 'Add-on',
      execAs: 'Execute as', me: 'Me (alex.doe@example.com)', who: 'Who has access', only: 'Only myself',
      depId: 'Deployment ID', url: 'URL', copyBtn: 'Copy', add: 'Add to Chrome', addQ: 'Add “Inbox blocks”?', addExt: 'Add extension', store: 'Chrome Web Store', ext: 'Extensions', manage: 'Manage extensions',
      done: 'Setup done for alex.doe@example.com.', rename: 'Project name', newProject: 'New project', settings: 'Project Settings', files: 'Files', script: 'Script', version: 'Version', newVersion: 'New version', share: 'Share', general: 'General access', anyone: 'Anyone with the link', viewer: 'Viewer', copyLink: 'Copy link',
    },

    step1: {
      title: 'Get your own copy', sub: 'The script that sorts your mail lives in your Google account.',
      pip: 'First I move into your account. Nobody else sees your mail.',
      caps: ['Open the template link, press {info} <b>Overview</b>', 'Press {dupe} <b>Make a copy</b>', 'From now on you work in <b>Copy of Inbox blocks</b>. That one is yours.']
    },
    step2: {
      title: 'Run it, then allow it', sub: 'Google asks once if your script may use your Gmail.',
      pip: "A warning? That's normal. Your copy is new, so Google hasn't met it.",
      caps: ['Choose <b>setup</b>', 'Press <b>Run</b>', '<b>Review permissions</b>, pick your account', '<b>Advanced</b>', '<b>Go to … (unsafe)</b>', 'Tick <b>Select all</b>', '<b>Continue</b>', 'Wait for <b>Setup done</b> in the log. A big inbox keeps sorting by itself.']
    },
    step3: {
      title: 'Publish it, only for you', sub: 'This makes the private link your blocks read from.',
      pip: '“Only myself” means only you can open this link.',
      caps: ['<b>Deploy</b> → <b>New deployment</b>', '{gear} → <b>Web app</b>', 'Keep <b>Only myself</b>', 'Press <b>Deploy</b>', 'Copy the <b>URL</b>, the one ending in <b>/exec</b>']
    },
    step4: {
      title: 'Put the blocks in Gmail', sub: 'Add the extension and give it your link.',
      pip: "Paste the link and I'm home!",
      caps: ['<b>Add to Chrome</b> → <b>Add extension</b>', '{puzzle} → <b>Inbox blocks</b>', 'Paste your link', '<b>Agree and connect</b>', 'Reload Gmail. Done!']
    },
    byhand: {
      title: 'Or build it by hand', sub: 'Only if nobody sent you a template link.',
      pip: "Five files to paste, then I'm in.",
      caps: ['Open <b>script.google.com</b>, press <b>New project</b>', '{gear} <b>Project Settings</b>: tick the box about <b>appsscript.json</b>', '{plus} → <b>Script</b>: Classifier, WebApp. Then {plus} → <b>HTML</b>: Phone', 'Copy each file from GitHub, paste it over, {disk} <b>Save</b>']
    },
    update: {
      title: 'Update your script', sub: 'When a new version comes out.',
      pip: 'Your link stays the same. The extension updates itself.',
      caps: ['Paste the changed files over the old ones, {disk} <b>Save</b>', '<b>Deploy</b> → <b>Manage deployments</b>', '{pencil} → <b>New version</b> → <b>Deploy</b>']
    },
    phone: {
      title: 'Take it with you', sub: 'Optional: the same blocks, as a page on your phone.',
      pip: 'Codes copy with one tap.',
      caps: ['In the extension settings: <b>Copy phone link</b>', 'Open it on your phone, same Google account', '<b>Add to Home Screen</b>']
    },
    share: {
      title: 'Share it with a friend', sub: 'Make a clean template once, then send one link.',
      pip: 'Friends get their own copy. Your mail stays yours.',
      caps: ['Copy your project, name it <b>Inbox blocks</b>', '<b>Share</b> → <b>Anyone with the link</b> → <b>Viewer</b>', 'Send the link', 'Never run <b>setup</b> in the template, so it stays clean.']
    },

    day: {
      codes: ['Codes, ready to copy', 'No need to open the mail.'],
      pip: ['Click Pip', 'for a one-line summary.'],
      say: '3 from people · 2 fresh codes',
      move: ['Wrong block?', 'Press {dots} and pick one. Their next mail goes there too.'],
      noise: ['Too much noise?', 'See who sends the most, and stop them.'],
      clean: ['A tidy inbox, by itself', 'Old codes and noise move out. Nothing is deleted.'],
      list: ['Miss the old list?', 'List view brings it back.']
    },

    moods: ['All calm', 'New mail', 'Updating', 'Account alert', 'Code copied', 'Sender moved', 'Something failed', 'You are away']
  },

  vi: {
    hero: { tag: ['Gmail của bạn, chia theo', 'việc cần bạn làm.'], buttons: ['Cài đặt', 'Chrome Web Store', 'English'] },

    blocks: {
      people: 'Thư do người thật viết cho bạn',
      codes: 'Mã OTP, bấm là chép',
      account: 'Chỉ cảnh báo bảo mật thật',
      updates: 'Hóa đơn, bưu kiện, vé',
      noise: 'Quảng cáo, bản tin: chỉ đếm, không liệt kê từng thư'
    },

    how: {
      title: 'Thư của bạn không đi đâu cả',
      zone: 'Tài khoản Google và thiết bị của chính bạn',
      gmail: ['Gmail', 'thư mới đến'],
      script: ['Script của bạn', 'cứ 5 phút chia thư một lần'],
      home: ['Các khối', 'trên máy tính và điện thoại'],
      none: 'Không qua máy chủ nào khác',
      noneSub: 'Không ai khác xem được.'
    },

    route: {
      title: '4 việc nhỏ, khoảng 10 phút, làm một lần',
      stops: [['Tạo bản sao', '2 phút'], ['Chạy, cho phép', '3 phút'], ['Đăng cho mình', '2 phút'], ['Thêm vào Chrome', '2 phút']],
      end: 'Xong!'
    },

    ui: {
      template: 'Inbox blocks', mine: 'Bản sao của Inbox blocks', overview: 'Tổng quan',
      deploy: 'Triển khai', run: 'Chạy', debug: 'Gỡ lỗi', log: 'Nhật ký thực thi', details: 'Chi tiết về dự án',
      need: 'Cần cấp quyền', needSub: 'Dự án này cần bạn cho phép để truy cập dữ liệu của bạn.', review: 'Xem lại quyền', cancel: 'Hủy',
      unverified: 'Google chưa xác minh ứng dụng này', advanced: 'Nâng cao', safety: 'Quay lại trang an toàn', goto: 'Đi tới Bản sao của Inbox blocks (không an toàn)',
      wants: 'Chọn những gì <b>Bản sao của Inbox blocks</b> có thể truy cập', all: 'Chọn tất cả', p1: 'Đọc, soạn, gửi và xóa vĩnh viễn tất cả email của bạn trong Gmail', p2: 'Kết nối với một dịch vụ bên ngoài', p3: 'Chạy khi bạn không có mặt', next: 'Tiếp tục',
      newDep: 'Tùy chọn triển khai mới', manageDep: 'Quản lý các bản triển khai', testDep: 'Thử nghiệm bản triển khai', type: 'Chọn loại', webapp: 'Ứng dụng web', api: 'Tệp thực thi API', addon: 'Tiện ích bổ sung',
      execAs: 'Thực thi với tư cách', me: 'Tôi (alex.doe@example.com)', who: 'Ai có quyền truy cập', only: 'Chỉ mình tôi',
      depId: 'Mã triển khai', url: 'URL', copyBtn: 'Sao chép', add: 'Thêm vào Chrome', addQ: 'Thêm “Inbox blocks”?', addExt: 'Thêm tiện ích', store: 'Cửa hàng Chrome trực tuyến', ext: 'Tiện ích', manage: 'Quản lý tiện ích',
      done: 'Setup done for alex.doe@example.com.', rename: 'Tên dự án', newProject: 'Dự án mới', settings: 'Cài đặt dự án', files: 'Tệp', script: 'Tập lệnh', version: 'Phiên bản', newVersion: 'Phiên bản mới', share: 'Chia sẻ', general: 'Quyền truy cập chung', anyone: 'Bất kỳ ai có đường liên kết', viewer: 'Người xem', copyLink: 'Sao chép đường liên kết',
    },

    step1: {
      title: 'Tạo bản sao cho bạn', sub: 'Script chia thư sẽ nằm trong tài khoản Google của bạn.',
      pip: 'Mình dọn về tài khoản của bạn trước nhé. Không ai khác thấy thư của bạn.',
      caps: ['Mở link project mẫu, bấm {info} <b>Tổng quan</b>', 'Bấm {dupe} <b>Tạo bản sao</b>', 'Từ đây bạn làm trong <b>Bản sao của Inbox blocks</b>. Đó mới là bản của bạn.']
    },
    step2: {
      title: 'Bấm Chạy, rồi cho phép', sub: 'Google chỉ hỏi một lần: script có được dùng Gmail của bạn không.',
      pip: 'Thấy cảnh báo thì đừng lo. Bản sao còn mới nên Google chưa biết nó.',
      caps: ['Chọn <b>setup</b>', 'Bấm <b>Chạy</b>', '<b>Xem lại quyền</b>, chọn tài khoản của bạn', '<b>Nâng cao</b>', '<b>Đi tới … (không an toàn)</b>', 'Tick <b>Chọn tất cả</b>', '<b>Tiếp tục</b>', 'Đợi dòng <b>Setup done</b> trong nhật ký. Hộp thư nhiều thì phần còn lại tự chạy tiếp.']
    },
    step3: {
      title: 'Đăng cho riêng mình', sub: 'Bước này tạo đường link riêng để các khối lấy thư.',
      pip: '“Chỉ mình tôi” nghĩa là chỉ bạn mở được link này.',
      caps: ['<b>Triển khai</b> → <b>Tùy chọn triển khai mới</b>', '{gear} → <b>Ứng dụng web</b>', 'Để <b>Chỉ mình tôi</b>', 'Bấm <b>Triển khai</b>', 'Sao chép <b>URL</b>, dòng có đuôi <b>/exec</b>']
    },
    step4: {
      title: 'Đưa các khối vào Gmail', sub: 'Cài extension rồi dán link của bạn vào.',
      pip: 'Dán link vào là mình về tới nhà!',
      caps: ['<b>Thêm vào Chrome</b> → <b>Thêm tiện ích</b>', '{puzzle} → <b>Inbox blocks</b>', 'Dán link của bạn', '<b>Agree and connect</b>', 'Tải lại Gmail. Xong!']
    },
    byhand: {
      title: 'Hoặc tự tạo bằng tay', sub: 'Chỉ khi chưa ai gửi bạn link project mẫu.',
      pip: 'Dán 5 file là mình vào được.',
      caps: ['Mở <b>script.google.com</b>, bấm <b>Dự án mới</b>', '{gear} <b>Cài đặt dự án</b>: tick ô có chữ <b>appsscript.json</b>', '{plus} → <b>Tập lệnh</b>: Classifier, WebApp. Rồi {plus} → <b>HTML</b>: Phone', 'Chép từng file trên GitHub, dán đè vào, bấm {disk} <b>Lưu</b>']
    },
    update: {
      title: 'Cập nhật script', sub: 'Khi có phiên bản mới.',
      pip: 'Link giữ nguyên. Extension thì tự cập nhật.',
      caps: ['Dán file mới đè lên file cũ, bấm {disk} <b>Lưu</b>', '<b>Triển khai</b> → <b>Quản lý các bản triển khai</b>', '{pencil} → <b>Phiên bản mới</b> → <b>Triển khai</b>']
    },
    phone: {
      title: 'Mang theo điện thoại', sub: 'Không bắt buộc: vẫn các khối đó, thành một trang trên điện thoại.',
      pip: 'Chép mã OTP bằng một chạm.',
      caps: ['Trong trang cài đặt extension: <b>Copy phone link</b>', 'Mở link trên điện thoại, đúng tài khoản Google', '<b>Thêm vào màn hình chính</b>']
    },
    share: {
      title: 'Chia sẻ cho bạn bè', sub: 'Tạo một project mẫu sạch, rồi chỉ cần gửi một link.',
      pip: 'Bạn bè có bản sao riêng. Thư của bạn vẫn là của bạn.',
      caps: ['Tạo bản sao project, đặt tên <b>Inbox blocks</b>', '<b>Chia sẻ</b> → <b>Bất kỳ ai có đường liên kết</b> → <b>Người xem</b>', 'Gửi link đi', 'Đừng chạy <b>setup</b> trong bản mẫu, để nó luôn sạch.']
    },

    day: {
      codes: ['Mã OTP hiện sẵn', 'Bấm Copy là xong, khỏi mở thư.'],
      pip: ['Bấm vào Pip', 'để nghe tóm tắt một dòng.'],
      say: '3 from people · 2 fresh codes',
      move: ['Thư nằm sai khối?', 'Bấm {dots} rồi chọn khối đúng. Thư sau của họ cũng vào đó.'],
      noise: ['Nhiều thư rác quá?', 'Xem ai gửi nhiều nhất rồi chặn luôn.'],
      clean: ['Inbox tự gọn', 'Mã cũ và thư rác tự rời đi. Không thư nào bị xóa.'],
      list: ['Nhớ danh sách cũ?', 'Bấm List view là có lại.']
    },

    moods: ['Bình thường', 'Có thư mới', 'Đang cập nhật', 'Cảnh báo tài khoản', 'Đã chép mã', 'Đã chuyển khối', 'Có lỗi', 'Bạn đi vắng']
  }
};
