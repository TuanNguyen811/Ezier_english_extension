![Ezier logo](icons/logoEz.png)

# Ezier Translate (Ezier English)

Extension Chrome/Edge tổng hợp các công cụ hỗ trợ **học tiếng Anh** trực tiếp trên trang web: **dịch nhanh**, **đọc (Text-to-Speech)**, **highlight** và **tuỳ chỉnh phím tắt** để thao tác cực nhanh khi đọc tài liệu.

## Tính năng chính

- **Dịch nhanh đoạn bôi đen**: chọn (select) văn bản trên trang và nhấn phím tắt để hiện **popup bản dịch**.
- **Đọc (TTS) đoạn bôi đen**:
  - Phím tắt **Play / Pause-Resume / Stop**.
  - **Chọn giọng đọc** theo danh sách voice của trình duyệt.
  - **Điều chỉnh tốc độ đọc**.
  - **Chế độ ngẫu nhiên giọng tiếng Anh**: random trong pool giọng tiếng Anh.
  - **Danh sách giọng yêu thích**: khi bật random, có thể chọn danh sách voice tiếng Anh yêu thích để random “đúng gu”; nếu không chọn, hệ thống tự fallback sang tất cả giọng tiếng Anh.
- **Highlight đoạn bôi đen** (3 mức màu): bôi đen văn bản và nhấn phím tắt để tô màu highlight.
- **Xoá highlight nhanh**: đưa con trỏ vào vùng đã highlight và nhấn phím tắt để bỏ highlight.
- **Tuỳ chỉnh giao diện popup dịch**:
  - cỡ chữ (font size)
  - màu nền, nền trong suốt
  - màu chữ
  - màu viền
  - bật/tắt đổ bóng (box-shadow)

## Phím tắt mặc định

Các phím tắt có thể thay đổi trong trang **Options** (cấu hình). Mặc định hiện tại:

- **Dịch**: `C`
- **TTS Play**: `1`
- **TTS Pause/Resume**: `2`
- **TTS Stop**: `3`
- **Highlight 1**: `4`
- **Highlight 2**: `5`
- **Highlight 3**: `6`
- **Remove highlight**: `7`

Bạn có thể đặt phím tắt dạng tổ hợp như `Ctrl+Shift+X`, hoặc chỉ modifier như `Alt` (tuỳ trường hợp).

## Cách dùng nhanh

1. Mở trang web bất kỳ.
2. **Bôi đen** một đoạn văn bản.
3. Nhấn phím tắt:
   - `C` để **dịch** và xem popup.
   - `1` để **đọc** đoạn đã bôi đen.
   - `4/5/6` để **highlight**.
4. Nhấn ra ngoài popup để ẩn popup dịch.

Popup dịch hỗ trợ 2 chế độ vị trí:
- **Fixed**: cố định góc dưới-trái.
- **Auto Position**: hiện gần vùng văn bản đang bôi đen.

## Cấu hình (Options)

- Nhấn vào icon extension để mở trang cấu hình, hoặc mở trang Options của extension.
- Các nhóm cấu hình chính:
  - Ngôn ngữ dịch: `fromLang` (auto) và `toLang` (mặc định vi).
  - Phím tắt cho dịch / TTS / highlight.
  - TTS:
    - chọn `Voice`
    - chỉnh `Rate`
    - bật **Random English Voice** + chọn **Favorite Voices**
  - Giao diện popup: font size, màu sắc, trong suốt, đổ bóng.

## Demo giao diện (Options)

Các ảnh demo trong README lấy từ thư mục `docs/screenshots/`.

Đặt ảnh vào đúng đường dẫn/tên file sau để README tự hiển thị:
- `docs/screenshots/options-language.png`
- `docs/screenshots/options-shortcuts.png`
- `docs/screenshots/options-highlight.png`
- `docs/screenshots/options-tts.png`
- `docs/screenshots/options-ui.png`

![Ngôn ngữ](docs/screenshots/options-language.png)

_Chọn ngôn ngữ nguồn/đích cho tính năng dịch._

![Phím tắt](docs/screenshots/options-shortcuts.png)

_Tuỳ chỉnh phím tắt cho dịch, TTS, highlight và xoá highlight._

![Highlight](docs/screenshots/options-highlight.png)

_Cấu hình 3 style highlight (màu + phím tắt)._

![Text-to-Speech](docs/screenshots/options-tts.png)

_Chọn giọng đọc, bật random tiếng Anh, danh sách giọng yêu thích và chỉnh tốc độ đọc._

![Giao diện Popup](docs/screenshots/options-ui.png)

_Tuỳ chỉnh giao diện popup dịch: cỡ chữ, màu sắc, nền trong suốt, Auto Position và đổ bóng._

## Cài đặt (Load unpacked)

### Chrome
1. Vào `chrome://extensions/`
2. Bật **Developer mode**
3. Chọn **Load unpacked**
4. Chọn thư mục dự án (thư mục chứa `manifest.json`)

### Microsoft Edge
1. Vào `edge://extensions/`
2. Bật **Developer mode**
3. Chọn **Load unpacked**
4. Chọn thư mục dự án

## Quyền (Permissions)

- `storage`: lưu cấu hình người dùng (phím tắt, màu sắc, TTS…)
- `host_permissions`:
  - `https://clients5.google.com/*`
  - `https://translate.googleapis.com/*`

## Ghi chú / Giới hạn

- Dịch sử dụng endpoint web của Google Translate (không cần API key) nên có thể bị giới hạn/gián đoạn tuỳ thời điểm mạng.
- TTS dùng **Web Speech API** (`speechSynthesis`), chất lượng và số lượng giọng phụ thuộc hệ điều hành/trình duyệt đã cài.

## Cấu trúc dự án

- `manifest.json`: khai báo extension (MV3)
- `background.js`: service worker (dịch, settings)
- `content.js`: xử lý chọn text, popup dịch, TTS, highlight, phím tắt
- `options.html`, `options.js`: trang cấu hình
- `popup.css`: style cho popup (dịch + TTS indicator)
- `icons/`: icon extension
