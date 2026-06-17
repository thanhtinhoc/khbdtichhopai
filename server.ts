import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Increase body parsing limits to handle large document HTML
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Helper function to call GenerateContent with multi-tiered retries and fallbacks (with exponential/incremental backoffs) to robustly survive 503/429 transient errors
async function generateContentWithRetry(ai: any, params: {
  contents: string;
  config: any;
  primaryModel?: string;
  fallbackModel?: string;
}) {
  const modelsToTry = [
    params.primaryModel || "gemini-3.5-flash",
    params.fallbackModel || "gemini-3.1-flash-lite",
  ];
  
  let lastError: any = null;
  
  for (let i = 0; i < modelsToTry.length; i++) {
    const modelName = modelsToTry[i];
    
    // Attempt 1 for this specific model
    try {
      console.log(`[Gemini Engine] Trying model: ${modelName} (Attempt 1)`);
      const response = await ai.models.generateContent({
        model: modelName,
        contents: params.contents,
        config: params.config
      });
      console.log(`[Gemini Engine] Generation success using: ${modelName}`);
      return response;
    } catch (error: any) {
      console.log(`[Gemini Engine Info] Model ${modelName} Attempt 1 was temporarily unavailable. Retrying shortly.`);
      lastError = error;
    }

    // Attempt 2 for this same model after an incremental delay (since 503/429 spikes are highly transient, a short break can clear it)
    const delayMs = 1500;
    console.log(`[Gemini Engine] Waiting ${delayMs}ms before retry...`);
    await new Promise(resolve => setTimeout(resolve, delayMs));

    try {
      console.log(`[Gemini Engine] Trying model: ${modelName} (Attempt 2)`);
      const response = await ai.models.generateContent({
        model: modelName,
        contents: params.contents,
        config: params.config
      });
      console.log(`[Gemini Engine] Generation success using after retry: ${modelName}`);
      return response;
    } catch (error: any) {
      console.log(`[Gemini Engine Info] Model ${modelName} Attempt 2 was temporarily unavailable.`);
      lastError = error;
    }
  }

  throw lastError;
}

// Standard template for default AI Lesson Plan templates
const SAMPLE_AI_LESSON_PLANS: Record<string, string> = {
  sample_template: `
    <h3>KẾ HOẠCH BÀI DẠY MẪU (THAM CHIẾU)</h3>
    <p><strong>Môn:</strong> Tin học -- <strong>Lớp:</strong> 6</p>
    <p><strong>Chủ đề:</strong> Tìm kiếm thông tin trên Internet</p>
    <p><strong>I. Mục tiêu bài học:</strong></p>
    <ul>
      <li>Hiểu cách tìm kiếm thông tin hiệu quả bằng từ khóa.</li>
      <li><span class="ai-added" style="color: red;">[Tích hợp AI] Phát triển năng lực nhận biết và bước đầu sử dụng công cụ tìm kiếm tích hợp AI (như Gemini, Bing Copilot) để tìm thông tin, so sánh kết quả tự tìm với kết quả do AI gợi ý.</span></li>
    </ul>
    <p><strong>II. Thiết bị dạy học và học liệu:</strong></p>
    <ul>
      <li>Máy tính có kết nối Internet, máy chiếu.</li>
      <li><span class="ai-added" style="color: red;">[Tích hợp AI] Phiếu học tập hướng dẫn đặt câu hỏi (prompting) đơn giản cho chatbot học tập.</span></li>
    </ul>
    <p><strong>III. Tiến trình dạy học:</strong></p>
    <p><strong>Hoạt động 1: Mở đầu</strong></p>
    <p>Giáo viên yêu cầu học sinh thảo luận về các cách tìm kiếm thông tin hằng ngày.</p>
    <p><strong>Hoạt động 2: Hình thành kiến thức mới</strong></p>
    <p>Học sinh tìm hiểu tìm kiếm thông tin bằng từ khóa truyền thống.</p>
    <p><span class="ai-added" style="color: red;">[Tích hợp AI] Giáo viên giới thiệu thêm về công cụ tìm kiếm sử dụng trí tuệ nhân tạo (AI Search). Học sinh quan sát giáo viên minh họa nhập câu hỏi tự nhiên vào AI để thấy sự khác biệt về cách trả lời tổng hợp của AI so với trang web tìm kiếm thông thường.</span></p>
    <p><strong>Hoạt động 3: Luyện tập</strong></p>
    <p>Học sinh thực hành tìm thông tin về một chủ đề lịch sử/khoa học bằng cả hai phương pháp.</p>
    <p><span class="ai-added" style="color: red;">[Tích hợp AI] Thảo luận nhóm: Học sinh đối chiếu kết quả tìm được. Đánh giá xem kết quả của AI có luôn luôn chính xác 100% hay không, từ đó rút ra bài học về kiểm chứng thông tin, không sao chép máy móc kết quả từ AI, nhận biết giới hạn của AI (hay sinh thông tin sai lệch).</span></p>
    <p><strong>Hoạt động 4: Vận dụng</strong></p>
    <p>Học sinh xây dựng một báo cáo ngắn giới thiệu một danh lam thắng cảnh.</p>
    <p><span class="ai-added" style="color: red;">[Tích hợp AI] Học sinh có thể dùng AI để gợi ý dàn ý (outline) cho báo cáo, sau đó tự viết nội dung chi tiết dựa trên các tài liệu chính thống để tôn trọng bản quyền và tính chân thực của thông tin.</span></p>
  `
};
app.get("/api/proxy-image", async (req, res) => {
  const imageUrl = req.query.url as string;
  if (!imageUrl) {
    res.status(400).json({ error: "Yêu cầu tham số url" });
    return;
  }

  if (!imageUrl.startsWith("http://") && !imageUrl.startsWith("https://")) {
    res.status(400).json({ error: "URL hình ảnh không hợp lệ" });
    return;
  }

  try {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      res.status(response.status).json({ error: `Không thể tải ảnh: ${response.statusText}` });
      return;
    }
    const contentType = response.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400"); // 1 day
    res.send(buffer);
  } catch (error: any) {
    console.error("Lỗi proxy hình ảnh:", error);
    res.status(500).json({ error: `Lỗi tải ảnh qua máy chủ: ${error.message || error}` });
  }
});

// API Route for integration using server-side Gemini API
app.post("/api/integrate", async (req, res) => {
  try {
    const {
      originalContentHtml,
      referenceContentHtml,
      settings,
      customApiKey
    } = req.body;

    if (!originalContentHtml) {
       res.status(400).json({ error: "Nội dung kế hoạch dạy học gốc không được để trống." });
       return;
    }

    const {
      gradeLevel = "THCS",
      grade = "Lớp 6",
      subject = "Tin học",
      lessonName = "",
      integrationLevel = "vừa",
      onlineTools = true,
      internetRequired = true,
      studentCategory = "bình thường"
    } = settings || {};

    // Get API Key: custom user key OR environment key
    const apiKeyToUse = customApiKey?.trim() || process.env.GEMINI_API_KEY;

    if (!apiKeyToUse) {
       res.status(400).json({ 
         error: "Thiếu GEMINI_API_KEY. Vui lòng nhập hoặc cấu hình API key." 
       });
       return;
    }

    // Initialize Google GenAI client targeting Gemini 3.5 Flash by default (or user selected)
    const ai = new GoogleGenAI({
      apiKey: apiKeyToUse,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // Structure pedagogic directives matching Decision 3439/QĐ-BGDĐT
    const levelDirectives = {
      "Tiểu học": `
        Cấp Tiểu học: Tập trung vào nhận diện AI trực quan trong đời sống (đồ chơi thông minh, thiết bị thông minh).
        Học cách trải nghiệm AI đơn giản dưới sự hướng dẫn (tìm kiếm bằng giọng nói, vẽ tranh AI, dịch đơn giản).
        Nguyên tắc cốt lõi: An toàn dữ liệu cá nhân (không nhập tên, tuổi, địa chỉ lên AI), quản lý thời gian sử dụng thiết bị, không lạm dụng AI, biết đặt câu hỏi đơn giản, nhận biết kết quả của AI có thể không chính xác và cần hỏi người lớn.
        Các hoạt động dạy học tích hợp nên cực kỳ đơn giản, trực quan, mang tính trò chơi hoặc quan sát thực tế.
      `,
      "THCS": `
        Cấp Trung học cơ sở: Học sinh học cách hiểu nguyên lý hoạt động cơ bản của AI dưới dạng mô hình hóa (đầu vào, dữ liệu huấn luyện, đầu ra, phản hồi).
        Biết sử dụng AI an toàn và văn minh để làm trợ lý học tập chủ động (nhập câu lệnh - prompt cơ bản để tóm tắt học tập, vẽ sơ đồ tư duy, làm flashcard, học từ vựng).
        Cần học cách kiểm chứng thông tin: phân biệt tin giả (fake news), ảo giác AI (hallucination), so sánh đối chiếu kết quả của AI với sách giáo khoa và tài liệu chính thống.
        Tìm hiểu trách nhiệm bản quyền tác giả: ghi rõ nguồn khi dùng văn bản/hình ảnh sinh ra từ AI, tôn trọng quyền riêng tư cá nhân.
        Đặt các hoạt động như thực hành tra cứu, đối chiếu kết quả, thảo luận nhóm về đạo đức AI.
      `,
      "THPT": `
        Cấp Trung học phổ thông: Hiểu sâu hơn về các hệ thống AI hiện đại (Mô hình ngôn ngữ lớn, Thị giác máy tính, Xử lý ngôn ngữ tự nhiên).
        Biết sử dụng các kỹ thuật Prompt nâng cao (Prompt engineering) phục vụ cho việc tự học, nghiên cứu khoa học học sinh, lập kế hoạch dự án.
        Kỹ năng đánh giá phản biện sâu sắc: Phân tích thiên lệch (bias) của AI, đánh giá chất lượng và rủi ro đạo đức, các vấn đề an ninh mạng, quyền sở hữu trí tuệ nâng cao.
        Liên hệ định hướng nghề nghiệp trong kỷ nguyên số và phát triển AI bền vững.
        Tổ chức các hoạt động nghiên cứu nhỏ, báo cáo dự án, viết prompt chuyên sâu, phân tích ưu nhược điểm của công cụ AI cụ thể.
      `
    }[gradeLevel as "Tiểu học" | "THCS" | "THPT"] || "Tích hợp năng lực AI phù hợp cấp học phổ thông.";

    // 1. STASH ALL IMAGES TO PRESERVE ORIGINAL GRAPHICS, CHARTS, DIAGRAMS & ILLUSTRATIONS BIT-FOR-BIT
    const imageMap: { [key: string]: string } = {};
    let imageCounter = 0;

    // Matches any <img ...> or <img ... /> tag
    const imgRegex = /<img\s+[^>]*>/gi;

    let stashedOriginalHtml = originalContentHtml;
    try {
      stashedOriginalHtml = originalContentHtml.replace(imgRegex, (match: string) => {
        const placeholderId = `preserved_original_img_${imageCounter++}`;
        imageMap[placeholderId] = match;
        
        let widthAttr = "";
        let heightAttr = "";
        let styleAttr = "";
        
        const widthMatch = match.match(/width=["']([^"']+)["']/i);
        if (widthMatch) widthAttr = ` width="${widthMatch[1]}"`;
        
        const heightMatch = match.match(/height=["']([^"']+)["']/i);
        if (heightMatch) heightAttr = ` height="${heightMatch[1]}"`;

        const styleMatch = match.match(/style=["']([^"']+)["']/i);
        if (styleMatch) styleAttr = ` style="${styleMatch[1]}"`;
        
        return `<img id="${placeholderId}" class="preserved-original-element" src="${placeholderId}.png" alt="Original visual element/image" ${widthAttr}${heightAttr}${styleAttr}/>`;
      });
    } catch (stashErr) {
      console.error("Lỗi khi trích xuất hình ảnh:", stashErr);
    }

    // 2. SIMPLIFY REFERENCE FILE IMAGES TO REDUCE API PAYLOAD & AVOID TIMEOUT / OVERFLOW
    let stashedReferenceHtml = referenceContentHtml || "";
    try {
      let refImageCounter = 0;
      stashedReferenceHtml = stashedReferenceHtml.replace(imgRegex, () => {
        return `<img src="ref_img_${refImageCounter++}.png" alt="Reference image element" />`;
      });
    } catch (refStashErr) {
      console.error("Lỗi khi rút gọn hình ảnh của giáo án tham chiếu:", refStashErr);
    }

    const systemInstruction = `
      Bạn là chuyên gia giáo dục phổ thông Việt Nam giàu kinh nghiệm và chuyên gia về trí tuệ nhân tạo (AI). 
      Nhiệm vụ của bạn là nhận vào nội dung một Kế hoạch bài dạy (Giáo án) ở định dạng HTML và chỉnh sửa, tích hợp thêm năng lực AI cho học sinh 
      theo tinh thần của Quyết định số 3439/QĐ-BGDĐT ngày 15/12/2025 của Bộ Giáo dục và Đào tạo Việt Nam.

      Các thiết lập của giáo viên:
      - Cấp học: ${gradeLevel}
      - Lớp: ${grade}
      - Môn học: ${subject}
      - Tên bài học: ${lessonName}
      - Mức độ tích hợp AI: ${integrationLevel} (chọn lọc mức độ can thiệp: nhẹ, vừa, hoặc sâu)
      - Sử dụng công cụ AI trực tuyến: ${onlineTools ? "Có sử dụng" : "Không sử dụng trực tiếp công cụ, chỉ giảng dạy lý thuyết/nhận thức"}
      - Yêu cầu thiết bị/Internet: ${internetRequired ? "Có kết nối Internet và máy tính/máy tính bảng" : "Không có Internet, giảng dạy không thiết bị hoặc thiết bị cục bộ"}
      - Đối tượng học sinh: ${studentCategory} (điều chỉnh hoạt động cho phù hợp độ khó: bình thường, hạn chế năng lực số, khá giỏi)

      Khung năng lực AI cần bám sát (Quyết định 3439):
      ${levelDirectives}

      QUY TẮC CHỈNH SỬA VÀ TÍCH HỢP AI NGHIÊM NGẶT - BẢO TOÀN ĐỊNH DẠNG:
      1. GIỮ NGUYÊN ĐỊNH DẠNG TUYỆT ĐỐI CỦA TÀI LIỆU GỐC: Không tự ý thay đổi, lược bớt, rút gọn hay viết lại bất cứ nội dung chuyên môn gốc nào của bài học. Giữ nguyên vẹn 100% tất cả định dạng, bảng biểu (table, tr, td), các mục tiêu, các đoạn văn, danh sách và hình ảnh. KHÔNG được thay đổi số cột/dòng của bảng hay gộp các ô trong bảng làm lệch định dạng nguyên bản. Phần nội dung gốc tuyệt đối KHÔNG được chứa hay sửa đổi định dạng, chỉ chèn chữ mới vào.
      2. BẢO TOÀN TOÀN BỘ HÌNH ẢNH, SƠ ĐỒ VÀ BIỂU ĐỒ GỐC: 
         - Tài liệu gốc chứa các hình ảnh, sơ đồ vẽ tay, sơ đồ tư duy, bảng số liệu, biểu đồ cột biểu diễn dưới dạng thẻ giữ chỗ:
           <img id="preserved_original_img_X" class="preserved-original-element" src="preserved_original_img_X.png" alt="..." ... />
         - Đây là các đối tượng hình ảnh, biểu đồ cột, biểu đồ tròn, sơ đồ mạch, sơ đồ quan hệ... cực kỳ quan trọng của giáo án gốc.
         - Bạn TUYỆT ĐỐI KHÔNG ĐƯỢC XÓA, di chuyển vị trí, gộp, hay thay thế bất kỳ thẻ ảnh nào có chứa "preserved_original_img_". Các thẻ này phải nằm nguyên vẹn tại đúng vị trí tương đối so với văn bản gốc của chúng. Sắp xếp của chúng trong đoạn văn, bảng biểu, danh sách hay các ô phải được bảo đảm hoàn toàn giống hệt tài liệu đầu vào.
      3. TỔNG THỂ TÍCH HỢP AI:
         a) Bổ sung Năng lực AI vào mục Năng lực đặc thù (hoặc Năng lực Tin học ở Phần I. Mục tiêu): Ở cuối danh sách Năng lực đặc thù hoặc Năng lực Tin học, bạn hãy chèn thêm đúng một dòng ghi:
            <span class="ai-added" style="color: red;">- Năng lực AI: Nhận biết được [đối tượng/thuật ngữ/chủ đề trong bài học] cũng chính là các "dữ liệu" đầu vào giúp máy tính và Trí tuệ nhân tạo (AI) học hỏi để đưa ra quyết định tự động.</span>
            (Ví dụ: "Nhận biết được chữ, âm thanh, hình ảnh cũng chính là các 'dữ liệu' đầu vào giúp máy tính và Trí tuệ nhân tạo (AI) học hỏi để đưa ra quyết định tự động."). Hãy cấu trúc câu linh hoạt bám sát theo mẫu trên để phù hợp nhất với chủ đề cụ thể của bài học.
         b) CHỈ tích hợp AI vào 01 HOẠT ĐỘNG CỐT LÕI NHẤT trong giáo án: Trong Tiến trình dạy học (Các hoạt động học), phân tích giáo án gốc và CHỈ lựa chọn duy nhất 01 hoạt động cốt lõi nhất của bài học (ví dụ: hoạt động Hình thành kiến thức hoặc hoạt động Thực hành chính) để chèn tích hợp năng lực AI hoặc công cụ AI. Tất cả các hoạt động còn lại như Khởi động, Luyện tập phụ hay Vận dụng giữ nguyên vẹn bản gốc, KHÔNG được tích hợp thêm AI vào để tránh rườm rà.
      4. ĐÁNH DẤU NỘI DUNG MỚI: Bắt buộc bọc TOÀN BỘ các câu chữ, hoạt động mới được thêm hoặc bổ sung liên quan đến tích hợp AI bằng thẻ:
         <span class="ai-added" style="color: red;">[Nội dung tích hợp AI...]</span>
         Không được thiếu thẻ này, vì đây là căn cứ bắt buộc để hệ thống đổi màu chữ sang màu đỏ trong file Word kết quả.
      5. SỰ PHÙ HỢP PEDAGOGY:
         - Hoạt động cốt lõi được tích hợp AI phải gần gũi, dễ hiểu, khả thi cho học sinh phổ thông. Ưu tiên các hoạt động đơn giản như quan sát hình ảnh/văn bản do AI tạo ra, nhận xét, đối chiếu, thảo luận nhóm về máy học/năng lực của AI, so sánh kết quả tự tìm kiếm và chatbot AI.
      6. CHỈ ĐẦU RA LÀ HTML SẠCH: Bạn chỉ trả về duy nhất chuỗi HTML kết quả sau khi tích hợp. KHÔNG bọc trong khối code markdown \`\`\`html ... \`\`\`, KHÔNG kèm theo lời giải thích "Dưới đây là...", "Chúc bạn dạy tốt...". Chỉ duy nhất chuỗi HTML.
    `;

    let prompt = `
      Dưới đây là các tài liệu dữ liệu đầu vào:

      --- THÔNG TIN BÀI HỌC CỦA GIÁO VIÊN ---
      Tên bài học cần tích hợp: ${lessonName || "Kế hoạch dạy học gốc"}
      Môn học: ${subject} (${grade})
      Cấp học: ${gradeLevel}
      Mức độ chuyên sâu tích hợp: ${integrationLevel}
      Đặc điểm công nghệ: ${onlineTools ? "Có máy tính/máy tính bảng và internet để dùng AI" : "Dạy lý thuyết, thảo luận, không thực hành chatbot trực tiếp"}
      Học sinh: ${studentCategory}

      --- TỆP GIÁO ÁN MẪU THAM CHIẾU (NẾU CÓ) ---
      ${stashedReferenceHtml || "Không có tệp tham chiếu cụ thể. Hãy tự động tích hợp chuẩn hóa theo Quyết định 3439."}

      --- KẾ HOẠCH BÀI DẠY GỐC CẦN TÍCH HỢP ---
      ${stashedOriginalHtml}

      Hãy thực hiện tích hợp năng lực AI và trả về HTML sạch có bọc tất cả phần thêm mới trong thẻ <span class="ai-added" style="color: red;">...</span> theo đúng yêu cầu nghiêm ngặt ở trên.
    `;

    // Call Gemini API utilizing generateContentWithRetry targeting gemini-3.5-flash primarily and falling back on gemini-3.1-flash-lite if experiencing high load
    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      primaryModel: "gemini-3.5-flash",
      fallbackModel: "gemini-3.1-flash-lite",
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.2, // Lower temperature to prevent hallucinating on core school subject matter
      }
    });

    const outputText = response.text || "";
    
    // Clean up any potential markdown wrapped code backticks if model ignored instruction
    let cleanedHtml = outputText.trim();
    if (cleanedHtml.startsWith("```html")) {
      cleanedHtml = cleanedHtml.substring(7);
    }
    if (cleanedHtml.endsWith("```")) {
      cleanedHtml = cleanedHtml.substring(0, cleanedHtml.length - 3);
    }
    cleanedHtml = cleanedHtml.trim();

    // 3. RESTORE THE ORIGINAL PRESVED IMAGES INTO THE PROCESSED HTML OUTPUT
    let restoredHtml = cleanedHtml;
    try {
      for (const [placeholderId, originalImgTag] of Object.entries(imageMap)) {
        // Build regex to locate this specific image placeholder in Gemini's response
        const idRegex = new RegExp(`<img[^>]*id=["']${placeholderId}["'][^>]*>`, "gi");
        if (idRegex.test(restoredHtml)) {
          restoredHtml = restoredHtml.replace(idRegex, originalImgTag);
        } else {
          // Fallback 1: check if src is matching
          const srcRegex = new RegExp(`<img[^>]*src=["']${placeholderId}\\.png["'][^>]*>`, "gi");
          if (srcRegex.test(restoredHtml)) {
            restoredHtml = restoredHtml.replace(srcRegex, originalImgTag);
          } else {
            // Fallback 2: check if ID was stripped but src contains the placeholder ID
            const srcOnlyRegex = new RegExp(`src=["']${placeholderId}\\.png["']`, "gi");
            if (srcOnlyRegex.test(restoredHtml)) {
              const containerImgRegex = new RegExp(`<img[^>]*src=["']${placeholderId}\\.png["'][^>]*>`, "gi");
              restoredHtml = restoredHtml.replace(containerImgRegex, originalImgTag);
            } else {
              // Fallback 3: check if it's sitting as flat string or double brackets
              const wordRegex = new RegExp(placeholderId, "g");
              restoredHtml = restoredHtml.replace(wordRegex, originalImgTag);
            }
          }
        }
      }
    } catch (restoreErr) {
      console.error("Lỗi phục hồi hình ảnh gốc:", restoreErr);
    }

    res.json({
      success: true,
      integratedHtml: restoredHtml
    });

  } catch (error: any) {
    console.error("Gemini integration error:", error);
    // Trích xuất lỗi chi tiết từ Gemini nếu có (ví dụ: quota, key sai, model sai...)
    let detaliedErrorMessage = "Đã xảy ra lỗi không xác định trong quá trình phân tích và tích hợp giáo án.";
    if (error) {
      if (typeof error === "string") {
        detaliedErrorMessage = error;
      } else if (error.message) {
        detaliedErrorMessage = error.message;
      } else {
        detaliedErrorMessage = JSON.stringify(error);
      }
    }
    res.status(500).json({ 
      success: false, 
      error: detaliedErrorMessage
    });
  }
});

// Chặn toàn bộ lỗi route 404 của API đầu vào để bảo đảm luôn trả về JSON, tránh lọt xuống trả về trang HTML SPA
app.all("/api/*", (req, res) => {
  res.status(404).json({
    success: false,
    error: `Đường dẫn API ${req.method} ${req.originalUrl} không tồn tại hoặc cấu hình sai.`
  });
});

// Wrap server initialization to resolve CommonJS top-level await constraints during bundle
async function startServer() {
  // Provide standard reference templates for front-end demonstration
  app.get("/api/templates", (req, res) => {
    res.json(SAMPLE_AI_LESSON_PLANS);
  });

  // Vite Middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static server
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Start Server on 0.0.0.0:3000
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Lesson Plan Integrator running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Lỗi khởi tạo máy chủ:", error);
});
