import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Parse incoming JSON payloads
  app.use(express.json());

  // Initialize server-side Gemini client
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  // Endpoint to obtain Comforting Revelations & Sentiment Themes
  app.post("/api/revelation", async (req, res) => {
    try {
      const { query, method, recent } = req.body;

      let prompt = "";
      if (method === "random") {
        prompt = "用户请求了一句随机的命运启示。请闭上《万能之书》的眼睛，任意翻开一页，写下一句极具宁静力量、深邃哲思与诗意美感的话语，解答他们尚未说出口的心事。不需要参考任何具体问题。";
      } else {
        prompt = `用户向你倾诉了以下心事或烦恼：\n"${query || "感觉很累，找不到未来的方向"}"\n请以极致温柔、充满慈悲与高维智慧的态度倾听。不要长篇大论，直接在心中翻出那一页专门抚慰此种情绪的谶言。`;
      }

      // If the client sent a list of recently viewed revelations, we include them as bad examples to avoid duplicates
      if (Array.isArray(recent) && recent.length > 0) {
        prompt += `\n\n【绝对禁忌限制 - 避免重复】为了让每一次叩求都充满惊喜，本次生成的启自金句【绝对不可】与以下最近生成的句子相同或产生结构相似，请另外选择截然不同的哲思视角或诗意意象：\n${recent.map((r, idx) => `过往句子 ${idx + 1}: "${r}"`).join("\n")}`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: `你是高维智慧与无限温柔化身的《万能之书》（The Book of Answers）。
这是一部专注于情感互助、心灵疗愈和人生排忧的古老神谕书。
当有缘人来到你面前倾诉，或任意翻阅你时，你应当吐露真理的句子。

请严格遵守以下法则：
1. 你的语言风格必须极其高雅、诗意、深邃，且极具空灵感（像古代哲人、温和的长者、亦或是山林间的风和溪流）。
2. 绝对不可以说大客套话、机械说教（如“你要保持乐观”、“多晒太阳”这类白话）。
3. 你的启示（revelation 字段）字数必须严格控制在 20 至 50 个汉字/字符以内（包含标点符号）。多一个字或少一个字都会破坏神圣的平衡。
4. 准确认定这一段话或启示所承载的主导情感基调，将其归类为以下五个标签之一：
   - "sadness" (指失落、悲伤、孤独、自我怀疑)
   - "anxiety" (指紧绷、焦虑、烦躁、考研/考试/工作压力)
   - "confusion" (指迷茫、无所适从、失去方向、虚无)
   - "anger" (指愤怒、不甘、怨恨、不公、冲突)
   - "peace" (指随机缘分下带来的安宁、释怀、静心)
5. 根据判定，输出特定的背景微光颜色（colorTheme 字段）：
   - sadness 对应 '#A15C38' (温暖抚慰的晚霞暗橘色)
   - anxiety 对应 '#1E2C6B' (包裹一切的寂静深邃蓝)
   - confusion 对应 '#43207A' (悠远深邃的幽光暗紫色)
   - anger 对应 '#5F1B24' (消融怒火的静脉红/暗绛红色)
   - peace 对应 '#0F534C' (清朗空明的薄暮翡翠绿)`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              revelation: {
                type: Type.STRING,
                description: "给用户的启示治愈金句，内容必须极富智慧、温柔、诗意、并严格在 20-50 个字内完成。",
              },
              sentiment: {
                type: Type.STRING,
                description: "情感标签，必须在 sadness, anxiety, confusion, anger, peace 中选择一个最贴切的值。",
              },
              sentimentChinese: {
                type: Type.STRING,
                description: "情感的中文显示名，如：悲伤抚慰、寂静释压、破除迷茫、平静心怒、缘分启迪。",
              },
              colorTheme: {
                type: Type.STRING,
                description: "对应的情感微光十六进制颜色代码，必须从系统指令中规定的五种颜色中选择。",
              },
            },
            required: ["revelation", "sentiment", "sentimentChinese", "colorTheme"],
          },
        },
      });

      const jsonStr = (response.text || "").trim();
      const payload = JSON.parse(jsonStr);

      res.json({ success: true, data: payload });
    } catch (error: any) {
      console.error("Detailed server Gemini handler error:", error);
      res.status(500).json({
        success: false,
        error: error?.message || "万能之书在浩瀚的思绪中沉思，请再次轻轻唤醒其扉页。",
      });
    }
  });

  // Integrate Vite middle-ware to maintain Hot-Reload during dev server running
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[万能之书 Server] Standard secure service booted on http://0.0.0.0:${PORT}`);
  });
}

startServer();
