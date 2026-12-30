import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ALLOWED_CATEGORIES = [
  'food',
  'groceries',
  'utilities',
  'transport',
  'health',
  'education',
  'shopping',
  'entertainment',
  'housing',
  'salary',
  'other',
] as const;

let cachedAi: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

const app = express();
app.use(express.json({ limit: '12mb' }));

app.post('/api/scan-receipt', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }

    const { imageBase64, mimeType } = req.body ?? {};
    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      res.status(400).json({ error: 'Thiếu dữ liệu ảnh hóa đơn để quét.' });
      return;
    }

    const allowedMime = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
    const safeMime = typeof mimeType === 'string' && allowedMime.includes(mimeType)
      ? mimeType
      : 'image/jpeg';

    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    if (cleanBase64.length > 12 * 1024 * 1024) {
      res.status(413).json({ error: 'Ảnh hóa đơn quá lớn. Vui lòng chọn ảnh dưới 8MB.' });
      return;
    }

    const todayIso = new Date().toISOString().slice(0, 10);

    const interaction = await getAiClient().interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'Bạn là hệ thống trích xuất hóa đơn chi tiêu gia đình Việt Nam cho ứng dụng Ting Ting (EmMay JSC). ' +
        'Hãy đọc ảnh hóa đơn/biên lai và trả về JSON chính xác. ' +
        'Tổng tiền (amount) phải là số nguyên VND (ví dụ 150000 cho 150.000đ hoặc 150k). ' +
        'Ngày (date) định dạng YYYY-MM-DD (nếu không nhìn rõ thì dùng ngày hôm nay: ' + todayIso + '). ' +
        'Danh mục (category) chọn đúng 1 trong các giá trị: ' + ALLOWED_CATEGORIES.join(', ') + '. ' +
        'Nếu là hóa đơn siêu thị/chợ chọn groceries; ăn uống/cà phê/nhà hàng chọn food; điện/nước/internet/điện thoại chọn utilities; xăng/taxi/gửi xe chọn transport; thuốc/khám bệnh chọn health; học phí/sách chọn education; quần áo/đồ dùng chọn shopping; vui chơi/phim ảnh chọn entertainment; thuê nhà/phí chung cư chọn housing; còn lại chọn other. ' +
        'Tối đa 10 mặt hàng trong items. Nếu không phải hóa đơn, đặt confidence = "low" và mô tả rõ trong note.',
      input: [
        {
          type: 'image',
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: 'Hãy đọc hóa đơn này và trích xuất thông tin chi tiêu gia đình.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            merchant: { type: 'string', description: 'Tên cửa hàng / quán / đơn vị thu tiền' },
            title: { type: 'string', description: 'Tiêu đề ngắn gọn của khoản chi tiêu (ví dụ: Đi chợ WinMart, Ăn trưa Phở 24)' },
            amount: { type: 'number', description: 'Tổng số tiền thanh toán bằng VND (số dương)' },
            date: { type: 'string', description: 'Ngày trên hóa đơn theo định dạng YYYY-MM-DD' },
            category: {
              type: 'string',
              enum: [...ALLOWED_CATEGORIES],
              description: 'Danh mục chi tiêu phù hợp nhất',
            },
            note: { type: 'string', description: 'Tóm tắt ngắn các món chính hoặc ghi chú thêm' },
            confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  price: { type: 'number' },
                },
                required: ['name', 'price'],
              },
            },
          },
          required: ['merchant', 'title', 'amount', 'date', 'category', 'note', 'confidence', 'items'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'AI không trả về dữ liệu hóa đơn. Vui lòng chụp rõ nét hơn và thử lại.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date ?? ''))
      ? String(parsed.date)
      : todayIso;
    const safeCategory = ALLOWED_CATEGORIES.includes(parsed.category)
      ? parsed.category
      : 'other';

    res.json({
      merchant: String(parsed.merchant ?? '').slice(0, 120),
      title: String(parsed.title || parsed.merchant || 'Hóa đơn quét AI').slice(0, 120),
      amount: Math.max(0, Math.round(Number(parsed.amount) || 0)),
      date: validDate,
      category: safeCategory,
      note: String(parsed.note ?? '').slice(0, 400),
      confidence: ['high', 'medium', 'low'].includes(parsed.confidence) ? parsed.confidence : 'medium',
      items: Array.isArray(parsed.items)
        ? parsed.items.slice(0, 10).map((it: { name?: unknown; price?: unknown }) => ({
            name: String(it?.name ?? '').slice(0, 80),
            price: Math.max(0, Math.round(Number(it?.price) || 0)),
          }))
        : [],
    });
  } catch (err: unknown) {
    console.error('Receipt scan error:', err);
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('API_KEY') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
      res.status(403).json({
        error: 'Khóa API Gemini chưa hợp lệ. Vui lòng kiểm tra trong mục Settings > Secrets.',
      });
      return;
    }
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Hệ thống quét AI đang tạm hết lượt miễn phí. Vui lòng thử lại sau ít phút.',
      });
      return;
    }
    res.status(500).json({
      error: 'Không thể phân tích ảnh hóa đơn lúc này. Vui lòng thử lại với ảnh rõ nét hơn.',
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

async function startServer() {
  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const http = await import('http');
    const httpServer = http.createServer(app);
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-hmr-for-proxy',
          config() {
            return {
              server: {
                hmr: false,
                ws: false,
              },
            };
          },
          transform(code, id) {
            if (id.includes('vite/dist/client/client.mjs')) {
              return code
                .replace('await wsTransport.connect(handlers);', '// HMR WebSocket disabled for proxied preview')
                .replace('ws.send(JSON.stringify(data));', 'ws?.send(JSON.stringify(data));');
            }
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`Ting Ting server running on http://localhost:${PORT}`);
    });
  } else {
    const candidates = [
      path.resolve(process.cwd(), 'dist'),
      path.resolve(__dirname, '../dist'),
      path.resolve(__dirname, 'dist'),
    ];
    const distPath = candidates.find((p) => fs.existsSync(path.join(p, 'index.html'))) || candidates[0];
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Ting Ting server running on http://localhost:${PORT} (serving ${distPath})`);
    });
  }
}

startServer();
