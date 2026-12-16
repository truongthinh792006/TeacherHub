export const STORAGE_KEY_GEMINI_API_KEY = 'tocm_gemini_api_key';

export function getGeminiApiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY_GEMINI_API_KEY) || '';
  } catch {
    return '';
  }
}

export function setGeminiApiKey(key: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_GEMINI_API_KEY, key.trim());
  } catch (e) {
    console.error('Error saving Gemini API key', e);
  }
}

export interface GenerateLessonPlanParams {
  grade: string;
  subject?: string;
  lessonTitle: string;
  periods: number;
  notes?: string;
  model?: string;
}

export async function generateLessonPlanWithAI(params: GenerateLessonPlanParams): Promise<string> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('Chưa cấu hình Gemini API Key. Vui lòng nhập API Key trong Cài đặt hoặc tại hộp thoại này.');
  }

  const requestedModel = params.model || 'gemini-2.5-flash';
  const fallbackModels = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  const modelsToTry = [requestedModel, ...fallbackModels.filter((m) => m !== requestedModel)];

  const prompt = `
Bạn là một chuyên gia giáo dục và giáo viên dạy giỏi bộ môn ${params.subject || 'Tin học'} bậc THPT/THCS tại Việt Nam.
Hãy soạn một KẾ HOẠCH BÀI DẠY (GIÁO ÁN) hoàn chỉnh, chi tiết và chuẩn mực theo đúng quy định tại CÔNG VĂN 5512/BGDĐT của Bộ Giáo dục và Đào tạo cho bài học sau:

- Môn học: ${params.subject || 'Tin học'}
- Lớp: ${params.grade} (Chương trình GDPT 2018)
- Tên bài dạy: ${params.lessonTitle}
- Thời lượng thực hiện: ${params.periods} tiết
${params.notes ? `- Ghi chú / Trọng tâm: ${params.notes}` : ''}

YÊU CẦU CẤU TRÚC BẮT BUỘC THEO CÔNG VĂN 5512:

TÊN BÀI DẠY: [TÊN BÀI]
Môn học: Tin học; Lớp: ${params.grade}
Thời gian thực hiện: (${params.periods} tiết)

I. MỤC TIÊU
1. Về kiến thức:
- Nêu rõ các kiến thức học sinh cần nắm được sau bài học theo chuẩn cần đạt của CT GDPT 2018.
2. Về năng lực:
a) Năng lực chung: Tự chủ và tự học, Giao tiếp và hợp tác, Giải quyết vấn đề và sáng tạo.
b) Năng lực Tin học (Năng lực đặc thù): Chỉ rõ các thành tố NLa, NLb, NLc, NLd, NLe phù hợp với nội dung bài học.
3. Về phẩm chất:
- Chăm chỉ, Trung thực, Trách nhiệm...

II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU
1. Đối với giáo viên: Kế hoạch bài dạy, bài trình chiếu (Slide/Canva), phòng máy tính, phần mềm thực hành, phiếu học tập, video/hình ảnh minh họa...
2. Đối với học sinh: Sách giáo khoa, vở ghi, đồ dùng học tập, thiết bị có kết nối mạng (nếu có)...

III. TIẾN TRÌNH DẠY HỌC
Trình bày đầy đủ 4 HOẠT ĐỘNG DẠY HỌC. Mỗi hoạt động PHẢI CÓ ĐỦ 4 BƯỚC THỰC HIỆN (Chuyển giao nhiệm vụ -> Thực hiện nhiệm vụ -> Báo cáo, thảo luận -> Kết luận, nhận định) và nêu rõ Mục tiêu, Nội dung, Sản phẩm học tập:

1. Hoạt động 1: Mở đầu / Khởi động (Khoảng 5 - 7 phút)
a) Mục tiêu: Tạo hứng thú, kích hoạt kiến thức nền hoặc nêu vấn đề dẫn dắt vào bài mới.
b) Nội dung: Tình huống / câu hỏi / trò chơi tương tác (Kahoot/Quizizz) hoặc bài toán thực tế.
c) Sản phẩm: Câu trả lời của học sinh, sự nhận thức về vấn đề cần giải quyết.
d) Tổ chức thực hiện:
- Bước 1: Chuyển giao nhiệm vụ
- Bước 2: Thực hiện nhiệm vụ
- Bước 3: Báo cáo, thảo luận
- Bước 4: Kết luận, nhận định & Dẫn dắt vào bài

2. Hoạt động 2: Hình thành kiến thức mới (Khoảng 20 - 25 phút)
(Chia thành các nội dung/mục bài học cụ thể, mỗi mục có mục tiêu, nội dung, sản phẩm và 4 bước tổ chức rõ ràng).
a) Mục tiêu:
b) Nội dung:
c) Sản phẩm:
d) Tổ chức thực hiện (Bước 1 -> Bước 4):

3. Hoạt động 3: Luyện tập (Khoảng 10 - 12 phút)
a) Mục tiêu: Củng cố, rèn luyện kỹ năng thực hành / giải bài tập.
b) Nội dung: Hệ thống câu hỏi trắc nghiệm, bài tập tự luận, bài tập lập trình/thực hành trên máy.
c) Sản phẩm: Bài làm trên phiếu học tập hoặc mã nguồn/kết quả chạy thử trên máy.
d) Tổ chức thực hiện (Bước 1 -> Bước 4):

4. Hoạt động 4: Vận dụng (Khoảng 3 - 5 phút)
a) Mục tiêu: Vận dụng kiến thức vào thực tiễn cuộc sống hoặc phát triển bài toán nâng cao.
b) Nội dung: Nhiệm vụ giao về nhà hoặc dự án nhỏ.
c) Sản phẩm: Báo cáo, sản phẩm số, chương trình hoàn thiện.
d) Tổ chức thực hiện:

Hãy viết bằng tiếng Việt rõ ràng, sư phạm, chuẩn xác, sẵn sàng để giáo viên sử dụng hoặc in ấn ngay.
`;

  try {
    let lastError: Error | null = null;
    for (const model of modelsToTry) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 4096,
          },
        }),
      });

      if (response.status === 404) {
        const errorData = await response.json().catch(() => ({}));
        lastError = new Error(`Gemini API Error (404): ${errorData?.error?.message || response.statusText}`);
        continue;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData?.error?.message || response.statusText;
        throw new Error(`Gemini API Error (${response.status}): ${errorMsg}`);
      }

      const data = await response.json();
      const generatedText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!generatedText) {
        throw new Error('Gemini API không trả về nội dung hợp lệ.');
      }

      return generatedText;
    }

    throw lastError || new Error('Không tìm thấy mô hình Gemini khả dụng.');
  } catch (error: unknown) {
    console.error('Lỗi gọi Gemini API:', error);
    throw error;
  }
}

export function exportLessonPlanToWord(lessonTitle: string, grade: string, content: string): void {
  // Format markdown-like text to clean styled HTML for MS Word
  const formattedBody = content
    .replace(/^# (.*$)/gim, '<h1 style="text-align: center; font-size: 16pt; color: #000; text-transform: uppercase;">$1</h1>')
    .replace(/^## (.*$)/gim, '<h2 style="font-size: 14pt; color: #002060; margin-top: 14pt;">$1</h2>')
    .replace(/^### (.*$)/gim, '<h3 style="font-size: 13pt; color: #000; margin-top: 10pt;">$1</h3>')
    .replace(/^#### (.*$)/gim, '<h4 style="font-size: 13pt; font-weight: bold; margin-top: 8pt;">$1</h4>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '<p style="margin: 4pt 0;">&nbsp;</p>';
      if (trimmed.startsWith('<h1') || trimmed.startsWith('<h2') || trimmed.startsWith('<h3') || trimmed.startsWith('<h4')) {
        return trimmed;
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return `<p style="margin: 3pt 0 3pt 18pt; text-indent: -12pt;">• ${trimmed.substring(2)}</p>`;
      }
      return `<p style="margin: 4pt 0; text-align: justify; line-height: 1.35;">${trimmed}</p>`;
    })
    .join('');

  const htmlDocument = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${lessonTitle}</title>
      <style>
        body {
          font-family: 'Times New Roman', serif;
          font-size: 13pt;
          line-height: 1.35;
          margin: 1.5cm 1.5cm 1.5cm 2cm;
        }
        h1, h2, h3, h4 {
          font-family: 'Times New Roman', serif;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 10pt 0;
        }
        th, td {
          border: 1px solid black;
          padding: 6pt;
          font-size: 12pt;
        }
      </style>
    </head>
    <body>
      <div style="text-align: center; margin-bottom: 15pt;">
        <p style="font-size: 12pt; margin: 0;"><strong>TRƯỜNG THPT ....................................................</strong></p>
        <p style="font-size: 12pt; margin: 0;"><strong>TỔ CHUYÊN MÔN: TIN HỌC</strong></p>
        <p style="font-size: 11pt; font-style: italic; margin-top: 4pt;">(Kế hoạch bài dạy chuẩn Công văn 5512/BGDĐT)</p>
        <hr style="width: 40%; border: 0.5pt solid #000; margin: 8pt auto;" />
      </div>

      <div>
        ${formattedBody}
      </div>

      <div style="margin-top: 30pt; display: flex; justify-content: space-between; page-break-inside: avoid;">
        <div style="text-align: center; width: 45%;">
          <p style="margin: 0; font-weight: bold;">DUYỆT CỦA TỔ TRƯỞNG</p>
          <p style="margin: 4pt 0; font-style: italic; font-size: 11pt;">(Ký và ghi rõ họ tên)</p>
          <div style="height: 60pt;"></div>
        </div>
        <div style="text-align: center; width: 45%;">
          <p style="margin: 0; font-style: italic; font-size: 11pt;">Ngày ..... tháng ..... năm 202...</p>
          <p style="margin: 2pt 0; font-weight: bold;">GIÁO VIÊN SOẠN BÀI</p>
          <p style="margin: 4pt 0; font-style: italic; font-size: 11pt;">(Ký và ghi rõ họ tên)</p>
          <div style="height: 60pt;"></div>
        </div>
      </div>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff' + htmlDocument], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeTitle = lessonTitle.replace(/[^a-zA-Z0-9_\u00C0-\u1EF9]/g, '_');
  link.href = url;
  link.download = `GiaoAn_5512_Khoi${grade}_${safeTitle}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
