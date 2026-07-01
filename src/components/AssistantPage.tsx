import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bot, Send, Sparkles, Coffee, MessageSquare, AlertCircle, ArrowLeft, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { playSoftChime } from '../utils/audio';
import { supabase } from '../lib/supabase';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const SUGGESTIONS = [
  "نوشیدنی‌های خنک و مناسب تابستون رو معرفی کن 🍹",
  "قهوه لاته چیه و چه فرقی با اسپرسو داره؟ ☕",
  "یه دسر خوشمزه و پرطرفدار بهم پیشنهاد بده 🍰",
  "اسپرسو دبل قیمت چنده؟ 💵"
];

function FormatMessageText({ text }: { text: string }) {
    return (
        <div className="space-y-1.5 min-w-0 break-words leading-relaxed text-sm">
            {text.split('\n').map((line, idx) => {
                let isBullet = false;
                let cleanLine = line;
                if (line.trim().startsWith('-')) {
                    isBullet = true;
                    cleanLine = line.trim().substring(1).trim();
                } else if (line.trim().startsWith('* ')) {
                    isBullet = true;
                    cleanLine = line.trim().substring(2).trim();
                }

                const parts = cleanLine.split(/\*\*([^*]+)\*\*/g);
                const renderedLine = parts.map((part, i) => {
                    if (i % 2 === 1) {
                        return <strong key={i} className="font-black text-[#1B261B] bg-[#7FA980]/5 px-1 rounded">{part}</strong>;
                    }
                    return part;
                });

                if (isBullet) {
                    return (
                        <div key={idx} className="flex gap-2 items-start mr-3 my-1">
                            <span className="text-[#7FA980] mt-2 shrink-0 block w-1.5 h-1.5 rounded-full bg-[#7FA980]" />
                            <span className="flex-1 text-[#2D3A2D]">{renderedLine}</span>
                        </div>
                    );
                }

                return (
                    <p key={idx} className={line.trim() === "" ? "h-2" : "text-[#2D3A2D]"}>
                        {renderedLine}
                    </p>
                );
            })}
        </div>
    );
}

export default function AssistantPage({ onBack }: { onBack?: () => void; key?: string }) {
  const { menuItems, categories } = useAppContext();
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem("ravaq_assistant_messages");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        console.error("Error parsing saved assistant messages", e);
      }
    }
    return [
      {
        id: 'welcome',
        role: 'assistant',
        text: "سلام دوست من! خوشحالم که به بخش باریستای هوشمند رَواق اومدی. ☕\n\nمن اینجام تا بهت کمک کنم بهترین نوشیدنی و دسر رو انتخاب کنی، تفاوت طعم‌ها رو متوجه بشی یا هر سوالی داری پاسخ بدم. امروز هوس چه طعمی کردی؟ شیرین، تلخ، داغ یا خنک؟"
      }
    ];
  });
  const [inputVal, setInputVal] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("ravaq_assistant_messages", JSON.stringify(messages));
  }, [messages]);

  const handleClearHistory = () => {
    if (window.confirm("آیا می‌خواهید تاریخچه گفت‌وگو با دستیار پاک شود؟")) {
      const defaultWelcome: Message[] = [
        {
          id: 'welcome',
          role: 'assistant',
          text: "گفت‌وگو بازنشانی شد! ☕ چه کمکی می‌تونم بهت بکنم دوست خوبم؟"
        }
      ];
      setMessages(defaultWelcome);
      localStorage.setItem("ravaq_assistant_messages", JSON.stringify(defaultWelcome));
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = {
      id: Math.random().toString(),
      role: 'user',
      text: textToSend
    };

    setMessages(prev => [...prev, userMsg]);
    setInputVal("");
    setLoading(true);

    try {
      let fetchedText = "";
      
      // 1. Try server-side chat endpoint first
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: textToSend,
            history: messages,
            menuItems: menuItems || [],
            categories: categories || []
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.text) {
            fetchedText = data.text;
          }
        } else if (response.status === 404) {
          throw new Error("404_NOT_FOUND");
        } else {
          const data = await response.json();
          throw new Error(data.error || "Server responded with an error");
        }
      } catch (serverErr: any) {
        // 2. Fallback: Client-side direct call (ideal for Netlify static deployments)
        console.warn("Serving server-side API failed / 404. Falling back to client-side direct request.", serverErr);
        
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
        } catch (dbErr) {
          console.error("Failed to query API key from Supabase settings:", dbErr);
        }

        if (!apiKey) {
          apiKey = localStorage.getItem("ravaq_custom_api_key");
        }

        if (!apiKey) {
          throw new Error("کلید API تعریف نشده است.");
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

        if (!apiKey.startsWith("AIzaSy")) {
          // LLM7 OpenAI Proxy Key client-side fetch
          const payloadMessages = [
            { role: "system", content: systemInstruction }
          ];

          const sliced = messages.slice(-8); // include conversational memory
          sliced.forEach((msg: any) => {
            if (msg.id !== 'welcome') {
              payloadMessages.push({
                role: msg.role === 'assistant' ? 'assistant' : 'user',
                content: msg.text
              });
            }
          });

          payloadMessages.push({ role: "user", content: textToSend });

          const payload = {
            model: "gemini-3.5-flash",
            messages: payloadMessages,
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
            throw new Error(`LLM7 responded with status ${llm7Response.status}: ${errText}`);
          }

          const data = await llm7Response.json() as any;
          fetchedText = data.choices?.[0]?.message?.content || "پاسخی دریافت نشد دوست من.";
        } else {
          // Official Google Gemini API Key client-side fetch
          const contentsList: any[] = [];
          const slicedHistory = messages.slice(-8);
          slicedHistory.forEach((msg: any) => {
            if (msg.id !== 'welcome') {
              contentsList.push({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.text }]
              });
            }
          });
          contentsList.push({
            role: 'user',
            parts: [{ text: textToSend }]
          });

          const payload = {
            contents: contentsList,
            systemInstruction: {
              parts: [
                {
                  text: systemInstruction
                }
              ]
            },
            generationConfig: {
              temperature: 0.6
            }
          };

          const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
          });

          if (!geminiResponse.ok) {
            const errText = await geminiResponse.text();
            throw new Error(`Gemini API responded with status ${geminiResponse.status}: ${errText}`);
          }

          const data = await geminiResponse.json() as any;
          fetchedText = data.candidates?.[0]?.content?.parts?.[0]?.text || "پاسخی دریافت نشد دوست من.";
        }
      }

      if (fetchedText) {
        setMessages(prev => [...prev, {
          id: Math.random().toString(),
          role: 'assistant',
          text: fetchedText
        }]);
        try { playSoftChime(); } catch(e) {}
      } else {
        throw new Error("No response text returned");
      }
    } catch (e: any) {
      console.error("Failed to fetch response:", e);
      let errMsg = "شرمنده دوست من، مثل اینکه یه مشکل فنی کوچیک برام پیش اومده! لطفا یه بار دیگه امتحان کن. ☕💔";
      if (e.message && (e.message.includes("کلید API") || e.message.includes("تعریف نشده"))) {
        errMsg = "دوست خوبم، کلید ارتباط با هوش مصنوعی در سیستم همگام‌سازی نشده یا نامعتبره. کادر مدیریت کافه رَواق باید کلید را مجدداً ثبت نماید. ☕⚙️";
      }
      setMessages(prev => [...prev, {
        id: Math.random().toString(),
        role: 'assistant',
        text: errMsg
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="fixed inset-0 md:relative md:inset-auto md:h-[calc(100vh-120px)] max-w-2xl mx-auto flex flex-col bg-[#F9FBF9] md:bg-transparent p-3 sm:p-4 md:p-6 z-[100] overflow-hidden"
    >
      {/* Bot Chat Header */}
      <div className="bg-white rounded-2xl sm:rounded-[2rem] p-3 sm:p-4 shadow-sm border border-[#2D3A2D]/5 flex items-center justify-between gap-2 sm:gap-4 mb-3 sm:mb-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button 
              onClick={onBack}
              type="button"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border border-[#2D3A2D]/10 bg-white hover:bg-[#EBF4EB] text-[#2D3A2D]/70 hover:text-[#7FA980] transition-all cursor-pointer ml-0.5 sm:ml-1 select-none shrink-0"
              title="بازگشت به کافه"
            >
              <ArrowLeft size={16} className="sm:size-[18px]" />
            </button>
          )}
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#EBF4EB] rounded-full border border-[#7FA980]/20 flex items-center justify-center text-[#7FA980] relative shrink-0">
            <Bot size={20} className="sm:size-6" />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-emerald-500 border-2 border-white rounded-full animate-pulse" />
          </div>
          <div className="flex flex-col text-right min-w-0">
            <span className="font-serif font-black text-[#1B261B] text-sm sm:text-base truncate">دستیار هوشمند رَواق</span>
            <span className="text-[9px] sm:text-[10px] font-bold text-[#7FA980] flex items-center gap-1 mt-0.5">
              <Sparkles size={10} className="animate-spin text-[#7FA980]" /> پشتیبانی فعال با هوش مصنوعی
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleClearHistory}
            type="button"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#2D3A2D]/10 bg-white hover:bg-rose-50 text-[#2D3A2D]/50 hover:text-rose-500 transition-all flex items-center justify-center cursor-pointer select-none"
            title="پاک کردن تاریخچه چت"
          >
            <Trash2 size={14} className="sm:size-[16px]" />
          </button>
          <div className="bg-[#EBF4EB] text-[#7FA980] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold flex items-center gap-1">
            <Coffee size={12} className="sm:size-3.5" /> باریستا
          </div>
        </div>
      </div>

      {/* Message Container */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-4 space-y-3 px-1">
        {messages.map(msg => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'mr-auto flex-row-reverse' : 'ml-auto'}`}
          >
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
              msg.role === 'user' 
                ? 'bg-white border-[#2D3A2D]/10 text-[#2D3A2D]/60' 
                : 'bg-[#7FA980] border-[#7FA980]/10 text-white'
            }`}>
              {msg.role === 'user' ? <span className="text-[10px] font-bold">شما</span> : <Bot size={16} />}
            </div>

            {/* Bubble */}
            <div className={`rounded-[1.5rem] p-4 text-right shadow-sm ${
              msg.role === 'user'
                ? 'bg-[#7FA980] text-white rounded-tr-none'
                : 'bg-white text-[#2D3A2D] rounded-tl-none border border-[#2D3A2D]/5'
            }`}>
              {msg.role === 'user' ? (
                <p className="text-sm font-bold text-white break-words leading-relaxed">{msg.text}</p>
              ) : (
                <FormatMessageText text={msg.text} />
              )}
            </div>
          </motion.div>
        ))}

        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-3 ml-auto max-w-[80%]"
          >
            <div className="w-8 h-8 rounded-full bg-[#7FA980] text-white flex items-center justify-center shrink-0">
              <Bot size={16} />
            </div>
            <div className="bg-white rounded-[1.5rem] p-4 rounded-tl-none border border-[#2D3A2D]/5 shadow-sm">
              <div className="flex gap-1 items-center justify-center py-1 px-3">
                <span className="w-2.5 h-2.5 bg-[#7FA980] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2.5 h-2.5 bg-[#7FA980] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2.5 h-2.5 bg-[#7FA980] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Pills */}
      {messages.length === 1 && !loading && (
        <div className="grid grid-cols-2 gap-2 mb-3 shrink-0">
          {SUGGESTIONS.map((s, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(s)}
              className="bg-white hover:bg-[#EBF4EB] hover:text-[#7FA980] border border-[#2D3A2D]/5 hover:border-[#7FA980]/20 rounded-xl p-2.5 text-right text-[10px] sm:text-xs font-bold text-[#2D3A2D]/70 transition-all shadow-sm truncate"
              title={s}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Send Input Bar */}
      <form 
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage(inputVal);
        }}
        className="relative flex items-center gap-2 shrink-0 bg-white border border-[#2D3A2D]/10 rounded-[1.8rem] p-1.5 pr-4 shadow-md focus-within:border-[#7FA980] transition-colors"
      >
        <input 
          type="text"
          value={inputVal}
          onChange={e => setInputVal(e.target.value)}
          placeholder="هر سوالی داری مطرح کن..."
          className="flex-1 bg-transparent border-none text-sm font-bold text-[#2D3A2D] placeholder-[#2D3A2D]/40 focus:outline-none focus:ring-0 text-right"
        />
        <button
          type="submit"
          disabled={!inputVal.trim() || loading}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shrink-0 ${
            inputVal.trim() && !loading
              ? 'bg-[#7FA980] text-white hover:bg-[#6C946D]'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          <Send size={16} className="scale-x-[-1] ml-0.5" />
        </button>
      </form>
    </motion.div>
  );
}
