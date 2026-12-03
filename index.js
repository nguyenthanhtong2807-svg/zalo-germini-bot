const express = require('express');
const axios = require('axios');
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(express.json());

// ĐIỀN THÔNG TIN CỦA BẠN VÀO 5 DÒNG DƯỚI ĐÂY
const GEMINI_API_KEY = "DIEN_GEMINI_API_KEY_CUA_BAN";
const ZALO_APP_ID = "DIEN_ZALO_APP_ID";
const ZALO_SECRET_KEY = "DIEN_ZALO_SECRET_KEY";
let ACCESS_TOKEN = "DAN_ACCESS_TOKEN_BAN_DAU_VAO_DAY";
let REFRESH_TOKEN = "DAN_REFRESH_TOKEN_BAN_DAU_VAO_DAY";

// ĐIỀN MÃ XÁC THỰC DOMAIN CỦA ZALO VÀO ĐÂY (Lấy ở Bước 3)
const ZALO_VERIFY_CODE = "DAN_MA_XAC_THUC_DOMAIN_CUA_ZALO_VAO_DAY";

const SYSTEM_PROMPT = "Bạn là nhân viên tư vấn của [Tên Shop]. Trả lời ngắn gọn, thân thiện, xưng em gọi anh/chị. Tuyệt đối không dùng ký tự dấu sao (*) hay dấu thăng (#).";
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// Trang chủ trả về mã xác thực Domain cho Zalo duyệt
app.get('/', (req, res) => {
  res.send(`<html><head><meta name="zalo-platform-site-verification" content="${ZALO_VERIFY_CODE}" /></head><body>Bot is running!</body></html>`);
});

// Hàm làm mới Token Zalo
async function refreshZaloToken() {
  const params = new URLSearchParams({
    refresh_token: REFRESH_TOKEN,
    app_id: ZALO_APP_ID,
    grant_type: 'refresh_token'
  });
  const res = await axios.post('https://zaloapp.com', params, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'secret_key': ZALO_SECRET_KEY }
  });
  if (res.data.access_token) {
    ACCESS_TOKEN = res.data.access_token;
    REFRESH_TOKEN = res.data.refresh_token;
    return ACCESS_TOKEN;
  }
}

// Hàm gửi tin Zalo
async function sendZaloMessage(userId, text) {
  const callApi = async (tk) => axios.post('https://zalo.me',
    { recipient: { user_id: userId }, message: { text } },
    { headers: { 'access_token': tk, 'Content-Type': 'application/json' } }
  );
  let res = await callApi(ACCESS_TOKEN);
  if (res.data.error === -216) {
    const newTk = await refreshZaloToken();
    await callApi(newTk);
  }
}

// Webhook nhận tin nhắn
app.post('/webhook', (req, res) => {
  res.status(200).send('OK');
  const data = req.body;
  if (data.event_name === 'user_send_text' && data.sender && data.message) {
    (async () => {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: data.message.text,
          config: { systemInstruction: SYSTEM_PROMPT }
        });
        await sendZaloMessage(data.sender.id, response.text);
      } catch (e) { console.error(e); }
    })();
  }
});

app.listen(process.env.PORT || 3000, () => console.log('Server started'));
