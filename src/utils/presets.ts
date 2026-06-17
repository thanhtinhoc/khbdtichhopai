/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PresetSubject } from "../types";

export const PRESET_SUBJECTS: PresetSubject[] = [
  { name: "Tin học", grades: ["Lớp 3", "Lớp 4", "Lớp 5", "Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9", "Lớp 10", "Lớp 11", "Lớp 12"] },
  { name: "Toán học", grades: ["Lớp 1", "Lớp 2", "Lớp 3", "Lớp 4", "Lớp 5", "Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9", "Lớp 10", "Lớp 11", "Lớp 12"] },
  { name: "Ngữ văn / Tiếng Việt", grades: ["Lớp 1", "Lớp 2", "Lớp 3", "Lớp 4", "Lớp 5", "Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9", "Lớp 10", "Lớp 11", "Lớp 12"] },
  { name: "Vật lý", grades: ["Lớp 10", "Lớp 11", "Lớp 12"] },
  { name: "Hóa học", grades: ["Lớp 10", "Lớp 11", "Lớp 12"] },
  { name: "Lịch sử và Địa lý", grades: ["Lớp 4", "Lớp 5", "Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9"] },
  { name: "Khoa học tự nhiên", grades: ["Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9"] },
  { name: "Công nghệ", grades: ["Lớp 3", "Lớp 4", "Lớp 5", "Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9", "Lớp 10", "Lớp 11", "Lớp 12"] },
  { name: "Hoạt động trải nghiệm", grades: ["Lớp 1", "Lớp 2", "Lớp 3", "Lớp 4", "Lớp 5", "Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9", "Lớp 10", "Lớp 11", "Lớp 12"] }
];

export const STUDENT_CATEGORIES = [
  { value: "bình thường", label: "Trung bình/Bình thường (Phổ thông)" },
  { value: "hạn chế năng lực số", label: "Còn hạn chế về năng lực số (Vùng khó khăn/Thiếu thiết bị)" },
  { value: "khá giỏi", label: "Khá giỏi (Lớp chuyên/Yêu cầu tư duy đột phá)" }
];

// High-fidelity real Vietnamese lesson plans
export const DEMO_ORIGINAL_LESSON_PLAN = `
<h3>KẾ HOẠCH BÀI DẠY (GIÁO ÁN GỐC)</h3>
<p><strong>BÀI: TÌM KIẾM THÔNG TIN TRÊN INTERNET</strong></p>
<p><strong>Môn học:</strong> Tin học -- <strong>Lớp:</strong> 6</p>
<p><strong>Thời lượng:</strong> 1 tiết (45 phút)</p>

<p><strong>I. Mục tiêu bài dạy</strong></p>
<p><strong>1. Kiến thức:</strong></p>
<ul>
  <li>Học sinh trình bày được khái niệm về công cụ tìm kiếm thông tin trên internet.</li>
  <li>Xác định được các bước cơ bản để thực hiện tìm kiếm thông tin bằng từ khóa.</li>
  <li>Hiểu được kết quả tìm kiếm là danh sách các trang web liên quan chứa từ khóa lựa chọn.</li>
</ul>
<p><strong>2. Năng lực chung:</strong></p>
<ul>
  <li>Năng lực tự lực tự học: Tự nghiên cứu sách giáo khoa, ghi chép và đưa ra câu hỏi.</li>
  <li>Năng lực giải quyết vấn đề và sáng tạo: Lựa chọn từ khóa thông minh để trả lời các câu đố tìm kiếm.</li>
</ul>
<p><strong>3. Phẩm chất:</strong></p>
<ul>
  <li>Trách nhiệm: Có ý thức tự giác hoàn thành nhiệm vụ được giao trong bài học.</li>
  <li>Chăm chỉ: Luôn cố gắng tìm kiếm thêm nguồn thông tin tự thực hành học tập trực tuyến.</li>
</ul>

<p><strong>II. Thiết bị dạy học và học liệu</strong></p>
<ul>
  <li>Phòng máy vi tính trường học (máy tính hoạt động tốt).</li>
  <li>Mạng Internet ổn định, máy chiếu của giáo viên.</li>
  <li>Sách giáo khoa Tin học 6, Phiếu học tập cá nhân.</li>
</ul>

<p><strong>III. Tiến trình dạy học</strong></p>

<p><strong>Hoạt động 1: Khởi động / Mở đầu (7 phút)</strong></p>
<p><strong>a) Mục tiêu:</strong> Tạo bầu không khí sôi nổi, khơi gợi nhu cầu tìm kiếm thông tin của học sinh.</p>
<p><strong>b) Nội dung:</strong> Giáo viên đưa ra câu hỏi: \"Làm thế nào để biết thông tin thời tiết hôm nay tại Hà Nội và nhiệt độ tuần sau nếu em không mở tivi trực tiếp?\"</p>
<p><strong>c) Sản phẩm:</strong> Câu trả lời bằng tiếng nói của học sinh về công cụ Google, Safari, Cốc Cốc.</p>
<p><strong>d) Tổ chức thực hiện:</strong> Giáo viên kêu gọi phát biểu ngẫu nhiên. Học sinh trả lời và giáo viên dẫn dắt vào bài mới.</p>

<p><strong>Hoạt động 2: Hình thành kiến thức mới (18 phút)</strong></p>
<p><strong>Nội dung 1: Công cụ tìm kiếm</strong></p>
<p><strong>a) Mục tiêu:</strong> Giúp học sinh gọi tên một số trang web tìm kiếm nổi tiếng.</p>
<p><strong>b) Nội dung:</strong> Đọc bảng thông tin SGK, ghi nhớ địa chỉ google.com, bing.com.</p>
<p><strong>c) Sản phẩm:</strong> Vở chép của học sinh về định nghĩa máy tìm kiếm.</p>
<p><strong>d) Tổ chức thực hiện:</strong> Giáo viên trình chiếu và kiểm tra bài cũ kết hợp giảng bài mới trực tiếp.</p>

<p><strong>Hoạt động 3: Luyện tập (13 phút)</strong></p>
<p><strong>a) Mục tiêu:</strong> Học sinh biết thực hiện thao tác gõ từ khóa và nhấp chuột lựa chọn link.</p>
<p><strong>b) Nội dung:</strong> Học sinh thực hiện tìm kiếm câu trả lời cho các câu hỏi: \"Hồ Gươm rộng bao nhiêu?\" hoặc \"Ai là người phát minh ra động cơ hơi nước?\".</p>
<p><strong>c) Sản phẩm:</strong> Kết quả trên màn hình máy tính học sinh và đáp án được viết vào phiếu.</p>
<p><strong>d) Tổ chức thực hiện:</strong> Giao nhiệm vụ cho từng bàn máy, học sinh làm việc độc lập hoặc cặp đôi học tập.</p>

<p><strong>Hoạt động 4: Vận dụng (7 phút)</strong></p>
<p><strong>a) Mục tiêu:</strong> Học sinh biết tổng hợp kiến thức để nâng cao hiểu biết.</p>
<p><strong>b) Nội dung:</strong> Giáo viên yêu cầu học sinh thảo luận cặp đôi về việc: \"Sau khi tìm kiếm được thông tin trên Internet, có phải thông tin nào cũng đúng hay không? Làm sao ta biết nó đúng?\"</p>
<p><strong>c) Sản phẩm:</strong> Câu trả lời chung của nhóm học sinh.</p>
<p><strong>d) Tổ chức thực hiện:</strong> Thảo luận nhanh và báo cáo trước lớp.</p>
`;

export const DEMO_REFERENCE_LESSON_PLAN = `
<h3>KẾ HOẠCH BÀI DẠY MẪU (THAM CHIẾU TÍCH HỢP AI CHUẨN)</h3>
<p><strong>BÀI: SỬ DỤNG MÁY TÌNH AN TOÀN</strong></p>
<p><strong>Môn học:</strong> Tin học -- <strong>Lớp:</strong> 6</p>

<p><strong>I. Mục tiêu bài dạy</strong></p>
<p><strong>1. Kiến thức:</strong></p>
<ul>
  <li>Trình bày cách sử dụng thiết bị kỹ thuật số đúng tư thế, an toàn điện.</li>
  <li><span class="ai-added" style="color: red;">[Hướng AI] Nhận biết sự hiện diện của phần mềm an ninh tích hợp trí tuệ nhân tạo (AI) giúp bảo vệ máy tính khỏi virus xâm nhập một cách thông minh.</span></li>
</ul>
<p><strong>2. Năng lực đặc thù / Năng lực AI bám sát QĐ 3439:</strong></p>
<ul>
  <li>Tự bảo vệ trước rủi ro mạng: HS bước đầu nhận diện và bảo mật tài khoản cá nhân, mật khẩu mạnh.</li>
  <li><span class="ai-added" style="color: red;">[Năng lực AI] Nhận biết được hành vi chia sẻ dữ liệu cá nhân bừa bãi sẽ làm AI khai thác thông tin riêng tư, từ đó có trách nhiệm bảo vệ dữ liệu cá nhân của mình khi sử dụng mạng có tích hợp AI.</span></li>
</ul>

<p><strong>II. Thiết bị dạy học và học liệu</strong></p>
<ul>
  <li>Máy tính, tivi trình chiếu.</li>
  <li><span class="ai-added" style="color: red;">[Học liệu AI] Video ngắn 2 phút mô tả rủi ro lộ lọt dữ liệu riêng tư khi tương tác với các ứng dụng AI Deepfake giả mạo hoặc chatbot trôi nổi bất hợp pháp.</span></li>
</ul>

<p><strong>III. Tiến trình dạy học</strong></p>
<p><strong>Hoạt động 2: Hình thành kiến thức mới (An toàn thông tin cá nhân)</strong></p>
<p><strong>a) Mục tiêu:</strong> Giúp học sinh hiểu tại sao không nên cung cấp mật khẩu, địa chỉ cho người lạ hay phần mềm tự động.</p>
<p><strong>b) Nội dung:</strong> Học sinh thảo luận trường hợp một cửa sổ chat hiện lên thu thập thông tin để nhận thưởng.</p>
<p><strong>c) Sản phẩm:</strong> Học sinh kết luận không chia sẻ dữ liệu thật.</p>
<p><strong>d) Tổ chức thực hiện:</strong></p>
<p>Học sinh chia nhóm nghiên cứu tình huống giả lập.</p>
<p><span class="ai-added" style="color: red;">[Gợi ý thực hành AI] Giáo viên dẫn dắt mở rộng: Các ứng dụng Trí tuệ nhân tạo (AI Chatbot) hoạt động bằng cách thu thập dữ liệu người dùng nhập vào để học tập. Do đó, nếu nhập số điện thoại hoặc hình ảnh cá nhân, các em vô tình chuyển dữ liệu đó cho AI lưu trữ học máy. Quy tắc vàng: Không nhập thông tin cá nhân bảo mật lên bất kì hệ thống AI công cộng nào.</span></p>
`;

export const EDUCATIONAL_WARNINGS = [
  "⚠️ Tuyệt đối không đưa dữ liệu cá nhân, thông tin bảo mật của học sinh lên công cụ AI công cộng.",
  "⚠️ Trí tuệ nhân tạo chỉ đóng vai trò trợ lý - không sử dụng AI thay thế hoàn toàn cho năng lực tư duy chủ động và phản biện của học sinh.",
  "⚠️ Giáo viên bắt buộc phải kiểm tra, thẩm định lại kỹ lưỡng mọi nội dung AI tích hợp trước khi triển khai thực tế trên lớp.",
  "⚠️ Nội dung do hệ thống AI tích hợp sinh ra chỉ mang tính chất hướng dẫn tham khảo, giáo viên cần chủ động tinh chỉnh sát với khả năng và cơ sở vật chất của nhà trường."
];

export const STEP_DESCRIPTIONS = [
  { step: 1, title: "Thiết lập cấu hình", desc: "Nhập thông tin bộ môn, lớp, cấp học và yêu cầu tích hợp năng lực AI dựa trên Quyết định số 3439/QĐ-BGDĐT." },
  { step: 2, title: "Tải tệp tài liệu", desc: "Tải lên Tệp gốc (chưa tích hợp) và Tệp mẫu tham chiếu (để hệ thống học văn phong sư phạm của bạn)." },
  { step: 3, title: "Phân tích & Tinh chỉnh", desc: "Một cú nhấp chuột để AI đọc cấu trúc và tiến hành đắp bổ sung nội dung năng lực AI một cách tinh tế." },
  { step: 4, title: "Đối chiếu & Biên tập", desc: "So sánh trực tiếp kết quả hai cột, chỉnh sửa ngay những nội dung AI thêm mới được tô đậm đỏ." },
  { step: 5, title: "Xuất bản & Sử dụng", desc: "Xuất ngay văn bản ra tệp định dạng .docx nguyên gốc chuẩn Bộ GD&ĐT với các phần AI có màu đỏ rực rỡ để trình duyệt trường học." }
];
