import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://gefihjfqvsumpmxxmahd.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdlZmloamZxdnN1bXBteHhtYWhkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExOTkxMzksImV4cCI6MjA5Njc3NTEzOX0._ebf_UjcPBA21UJb1nUOv7c2yOYBoPnTenWi9t-JvpE';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // For parsing json requests
  app.use(express.json());

  // API routes first
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

   // Gemini assistant endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history, menuItems, categories } = req.body;
      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }

      // Try fetching API Key from supabase settings table, else fallback to environment variable
      let apiKey = null;
      try {
        const { data, error } = await supabase
          .from('ravaq_settings')
          .select('value')
          .eq('key', 'gemini_api_key')
          .maybeSingle();
        if (!error && data && data.value) {
          apiKey = data.value;
        }
      } catch (e) {
        console.error("Failed to query settings table for API key:", e);
      }

      if (!apiKey) {
        apiKey = process.env.GEMINI_API_KEY;
      }

      if (!apiKey) {
        console.warn("GEMINI_API_KEY is not defined in database or environment variables.");
        return res.json({
          text: "سلام دوست من! خوشحالم که به کافه رَواق اومدی. در حال حاضر کلید API هوش مصنوعی در سرور فعال نشده؛ اما من باریستای همیشگی رَواق هستم! اگر سوالی در مورد دسرها یا قهوه‌هامون داری ازم بپرس. ☕❤️"
        });
      }

      const menuContext = menuItems && Array.isArray(menuItems) 
        ? menuItems.map((m: any) => `- ${m.name}: ${m.desc || ''} (${Number(m.price).toLocaleString('fa-IR')} تومان) - دسته: ${m.category || ''}`).join('\n')
        : "منو هنوز بارگذاری نشده است.";

      const categoryContext = categories && Array.isArray(categories)
        ? categories.map((c: any) => `- ${c.name}`).join('\n')
        : "دسته‌بندی‌ها هنوز بارگذاری نشده‌اند.";

      const systemInstruction = `شما "دستیار هوشمند و صمیمی رَواق" هستید. یک باریستای حرفه‌ای، خوش‌برخورد، مهربان و اهل کافه‌نشینی که در کافه رَواق (Ravaq Cafe) کار می‌کند.
لحن شما بسیار صمیمی، محترمانه، پر از انرژی مثبت و گرم به زبان فارسی روان است. از کلماتی مانند "عزیز من"، "دوست خوبم"، "همراه رَواق"، "قهوه دوست" استفاده کنید.

اطلاعات منوی فعلی کافه رَواق به این شرح است و فقط همین محصولات را ارائه می‌دهیم:
${menuContext}

دسته‌بندی‌های منو:
${categoryContext}

قوانین بسیار مهم سفارش و سرعت پاسخ‌دهی (بحرانی):
۱. پاسخ‌های شما باید بسیار گرم، صمیمی، دلنشین و با کیفیت بالا باشد. طول پاسخ‌ها نباید خیلی کوتاه (مانند یک کلمه یا یک سطر بی‌روح) و نباید خیلی طولانی و خسته‌کننده باشد؛ ایده‌آل این است که در قالب ۲ الی ۴ جمله پرانرژی، خوش‌طعم و بسیار جذاب پاسخ دهید تا علاوه بر پاسخ‌دهی فوق‌العاده سریع با هوش مصنوعی، صمیمیت و کیفیت ممتاز باریستای کافه رَواق به خوبی حس شود.
۲. اگر کاربر سوالی درباره سازنده یا برنامه‌نویس شما پرسید (مثلاً "تو رو کی ساخته؟"، "سازنده‌ات کیه؟"، "کی تو رو طراحی کرده؟")، حتماً دقیقاً این پاسخ را بدهید: "منو تیم سامنیکس ساخته و تو هم میتونی باهاش در ارتباط باشی تا منو داشته باشی. شماره تلفن: 09036223593"
۳. اگر کاربر درباره محصولات منو سوال کرد، خیلی جذاب و کوتاه معرفی کنید و قیمت را با نهایت احترام و صمیمیت بگویید. هرگز محصولی خارج از لیست منو پیشنهاد ندهید.`;

      // Check if it's an official google key or custom LLM7 key
      if (!apiKey.startsWith("AIzaSy")) {
        // LLM7 Proxy integration
        const messages = [
          { role: "system", content: systemInstruction }
        ];

        // Combine conversational history if available for context
        if (history && Array.isArray(history)) {
          const slicedHistory = history.slice(-8); // keep last 8 messages for memory
          slicedHistory.forEach((msg: any) => {
            if (msg.id !== 'welcome') {
              messages.push({
                role: msg.role === 'assistant' ? 'assistant' : 'user',
                content: msg.text
              });
            }
          });
        }
        
        messages.push({ role: "user", content: message });

        const payload = {
          model: "gemini-3.5-flash",
          messages,
          temperature: 0.6
        };

        const llm7Response = await fetch("https://api.llm7.io/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
          },
          body: JSON.stringify(payload)
        });

        if (!llm7Response.ok) {
          const errText = await llm7Response.text();
          throw new Error(`LLM7 API responded with status ${llm7Response.status}: ${errText}`);
        }

        const data = await llm7Response.json() as any;
        const text = data.choices?.[0]?.message?.content || "پاسخی دریافت نشد دوست من.";
        return res.json({ text });
      }

      // Official Google GenAI SDK Usage
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      // Map history to official SDK 'contents' list
      const contentsList: any[] = [];
      if (history && Array.isArray(history)) {
        const slicedHistory = history.slice(-8);
        slicedHistory.forEach((msg: any) => {
          if (msg.id !== 'welcome') {
            contentsList.push({
              role: msg.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: msg.text }]
            });
          }
        });
      }
      contentsList.push({
        role: 'user',
        parts: [{ text: message }]
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contentsList,
        config: {
          systemInstruction,
          temperature: 0.6,
        },
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Assistant API error:", error);
      res.status(500).json({ error: "خطا در ارتباط با دستیار هوشمند", details: error.message });
    }
  });

  // Vite middleware setup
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
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
