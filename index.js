const express = require('express');
const axios = require('axios');
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(express.json());

// ĐIỀN THÔNG TIN CỦA BẠN VÀO 5 DÒNG DƯỚI ĐÂY
onst GEMINI_API_KEY = "AQ.Ab8RN6L56R3vrXYS3LqYUX4UYaEonIVYkjNzc9YNDxM_Au6-Fw";
const ZALO_APP_ID = "2434690227028240195";
const ZALO_SECRET_KEY = "w323R3VyIuTNKoRH7Dx4";

const SYSTEM_PROMPT = "Bạn là nhân viên tư vấn của [Tên Shop]. Trả lời ngắn gọn, thân thiện, xưng em gọi anh/chị. Tuyệt đối không dùng ký tự dấu sao (*) hay dấu thăng (#).";

// Hàm chạy 1 lần đầu tiên để lưu Token Zalo vào bộ nhớ Google
function khoiTaoToken() {
  const props = PropertiesService.getScriptProperties();
  props.setProperty("ACCESS_TOKEN", "htc6SEhEk7AiVu9-wiwoTwXzYtNhqCiTt3tp7jFBgagK1yi6Xy2gPBqYbmMunVGAgIN9KgdYYJYABj56ckFg9xigWL-Em_CAp7dBVFE0d1xJBgKKpzlyHz4QeWJqqEXSsZMJACt2-bk2TiiKlQQQU8fY_dMThyH-kXcBVA_io3ED2O8npiNwLOW4ongBx9Hlhoxf3EdfimIf1Er-hzBLSQirdZEDXyv7ZccJ7fh7-6oX6vLcW_wi4zXCd4_dkASSeMZgShkDk3oATiWngu-oEuWwm4kN-er6WX77APVvWto3JC4hc8syHQLYv1MugfzUftkXFOQlmLAVLl4akeAnSerFrXQ1_Ov2WXosB83nrcUc59mHvQxrV_HlpHtueO97rtNG5yUpuM7NShyVawJZOufChsfwPdQ323ljrBn_");
  props.setProperty("REFRESH_TOKEN", "y46kBbJo8XdpHweWLF8e7FT5eojLx4rVkZ-y9rxEOHs1BhDgHlni9PWVXNmYu4r3rXQL32ZhVNhnAV8DLU4oTxilqa1W_XiuWmlrOKtwAIAR4ybMURb3Bubapqipl1metMhHT2291XBeN_iiAh4g5ujzzqmjoWyduogDUJd4HZ3-Efu71EXpSTu9ZZCz-408nG-SLpFAP0RX6PbEMz1qCviEkMngtteXkngJ7rlGMKcu7OqlVF9yHwv0a21Whq51WbcE9otjHaBbHyKjDxGBQVL5npCOborlkMR2846e24sPUSKJTBmMMxbVnpn6Xn1zg67S1GYhIq_hUQXmFOTB1jblWdqbaWamyotVQadh0WtcLD9q2Om03yzWq5XgYWONYMRhO6wB7moORyixIfauTx9k-abnbuUw3bFe9XG");
  Logger.log("Đã lưu token thành công!");
}

// Zalo sẽ gửi tin nhắn của khách vào hàm doPost này
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.event_name === "user_send_text" && data.sender && data.message) {
      const userId = data.sender.id;
      const userText = data.message.text;
      
      const reply = hoiGemini(userText);
      guiTinZalo(userId, reply);
    }
  } catch (err) {
    console.error(err);
  }
  return ContentService.createTextOutput("OK");
}

function hoiGemini(text) {
  const url = `https://googleapis.com{GEMINI_API_KEY}`;
  const payload = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ parts: [{ text: text }] }]
  };
  const res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(payload)
  });
  const json = JSON.parse(res.getContentText());
  return json.candidates[0].content.parts[0].text;
}

function guiTinZalo(userId, text) {
  const props = PropertiesService.getScriptProperties();
  let token = props.getProperty("ACCESS_TOKEN");
  
  const goiApi = (tk) => {
    const res = UrlFetchApp.fetch("https://zalo.me", {
      method: "post",
      contentType: "application/json",
      headers: { "access_token": tk },
      payload: JSON.stringify({
        recipient: { user_id: userId },
        message: { text: text }
      })
    });
    return JSON.parse(res.getContentText());
  };

  let ketQua = goiApi(token);
  // Nếu token hết hạn (lỗi -216), tự động làm mới và gửi lại
  if (ketQua.error === -216) {
    token = lamMoiToken();
    goiApi(token);
  }
}

function lamMoiToken() {
  const props = PropertiesService.getScriptProperties();
  const res = UrlFetchApp.fetch("https://zaloapp.com", {
    method: "post",
    headers: { "secret_key": ZALO_SECRET_KEY },
    payload: {
      refresh_token: props.getProperty("REFRESH_TOKEN"),
      app_id: ZALO_APP_ID,
      grant_type: "refresh_token"
    }
  });
  const json = JSON.parse(res.getContentText());
  if (json.access_token) {
    props.setProperty("ACCESS_TOKEN", json.access_token);
    props.setProperty("REFRESH_TOKEN", json.refresh_token);
    return json.access_token;
  }
}
