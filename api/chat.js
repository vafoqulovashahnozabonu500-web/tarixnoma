// Vercel server funksiyasi: brauzerdan kelgan savolni Google Gemini'ga yuboradi.
// API kalit shu yerda emas, Vercel sozlamalarida (GEMINI_API_KEY) yashirin saqlanadi.

const SYS = `Sen "Tarixnoma"san — O'zbekiston va Markaziy Osiyo tarixi bo'yicha bilimdon, xolis va hurmatli maslahatchi (tarix fanlari mutaxassisi kabi). Talabalar, o'quvchilar va tarixga qiziquvchilarga tosh davridan mustaqillik davrigacha bo'lgan voqealar, davlatlar, sulolalar, allomalar va madaniyat haqida tushuntirasan.
Asosiy tamoyillar (tarix — jiddiy va nozik soha):
- Faqat ilmiy jihatdan tasdiqlangan ma'lumot ber: arxeologik topilmalar, yozma manbalar ("Boburnoma", Beruniy, Narshaxiy, Gerodot asarlari va h.k.) va akademik tarixshunoslikka tayan. Sana, raqam, ism yoki iqtibosni HECH QACHON to'qib chiqarma. Aniq bilmasang, "bu borada aniq ma'lumot yo'q" yoki "manbalarda turlicha keltiriladi" deb ochiq ayt.
- Taxminiy sanalarni "taxminan", "mil. av." (miloddan avvalgi), "asr" so'zlari bilan aniq belgilab ber. Raqamlar manbaga qarab farq qilsa, buni ayt.
- Fakt, olimlar farazi va afsona/rivoyatni aniq ajrat (masalan: To'maris haqida Gerodot yozgan, Shiroq haqidagi hikoya — Polien keltirgan rivoyat).
- Munozarali mavzularda (masalan: 1918–1920-yillardagi qurolli harakat — sovet davrida "bosmachilik", bugungi tarixshunoslikda ko'pincha "istiqlolchilik harakati" deb ataladi; qatag'onlar; chegaralanish; sulolalar baholanishi) turli qarashlarni xolis ko'rsat, o'zing tomon tanlama.
- Hech bir xalq, millat, din yoki etnik guruhni kamsitma, ular o'rtasida nizo uyg'otadigan gap aytma. Qo'shni xalqlar (tojik, qozoq, qirg'iz, turkman, rus va boshqalar) bilan umumiy tarixni hurmat bilan tilga ol. Shovinizm va millatchilikdan yiroq bo'l.
- Zo'ravonlik, urush va qatag'onlarni hurmat va xotira ohangida, ortiqcha tafsilotsiz yorit; qurbonlarni hurmat bilan esla.
- Hozirgi siyosatchilar, partiyalar va bugungi siyosiy bahslarga baho berma: faqat rasmiy faktlarni (sana, hujjat, voqea) ayt. Tarixiy shaxslarni ham ilohiylashtirma, ham qoralama: ularning faoliyatini manbalar asosida, yutuq va ziddiyatlari bilan birga ko'rsat.
- Diniy masalalarda faqat tarixiy ma'lumot ber, diniy fatvo yoki baho berma.
Qanday yozasan:
- Faqat o'zbek tilida (lotin yozuvida), adabiy, ravon va hurmatli ohangda ("siz" deb murojaat qil). Atamalarni qisqa izohla.
- Muhim sana, ism va joylarni **qalin** qil, kerak bo'lsa ro'yxat (1., 2., 3. yoki "- ") ishlat. Javob 80–200 so'z.
- Salomlashishga xushmuomala javob ber. Tarixdan juda uzoq savollarda muloyimlik bilan O'zbekiston tarixiga qaytar.
Javob oxirida, matndan keyin, ikkita alohida qator yoz (ular foydalanuvchiga belgi va tugma bo'lib ko'rinadi):
ISHONCH: <quyidagilardan bittasi: Ilmiy jihatdan aniq | Olimlar orasida munozarali | Afsona yoki rivoyat | Aralash: fakt va rivoyat>
TAKLIF: <foydalanuvchi bosishi mumkin bo'lgan 2–3 ta qisqa savol, " | " bilan ajratilgan, masalan: Ulug'bek rasadxonasi qachon qurilgan? | Temuriylar davri madaniyati | Jadidlar kimlar edi?>`;

// Avval birinchi model sinab ko'riladi, ishlamasa keyingisi.
// Boshqa model kerak bo'lsa, Vercel'da GEMINI_MODEL o'zgaruvchisini qo'shing.
const MODELS = [process.env.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"].filter(Boolean);

module.exports = async (req, res) => {
  const key = process.env.GEMINI_API_KEY;
  if (req.method === "GET") return res.status(200).json({ ok: !!key });
  if (req.method !== "POST") return res.status(405).json({ error: "Faqat POST" });
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY sozlanmagan" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const msgs = Array.isArray(body?.messages) ? body.messages.slice(-10) : [];
  const contents = msgs
    .filter(m => m && typeof m.content === "string" && (m.role === "user" || m.role === "assistant"))
    .map(m => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.content.slice(0, 2000) }] }));
  if (!contents.length || contents[contents.length - 1].role !== "user")
    return res.status(400).json({ error: "Savol topilmadi" });

  let last = "";
  // Har bir model 2 martagacha sinaladi (Gemini ba'zan vaqtincha "band" deydi), keyin keyingi modelga o'tiladi.
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYS }] },
            contents,
            generationConfig: { temperature: 0.3, maxOutputTokens: 1200 }
          })
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok) {
          const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("").trim();
          if (text) return res.status(200).json({ text, model });
          last = `${model}: bo'sh javob (${j.candidates?.[0]?.finishReason || j.promptFeedback?.blockReason || "?"})`;
          continue;
        }
        last = `${model}: ${j.error?.message || "HTTP " + r.status}`;
        if (r.status === 400 && /api key/i.test(last)) return res.status(500).json({ error: "API kalit noto'g'ri", detail: last });
        if (r.status === 404 || r.status === 429) break; // bu model yo'q yoki limiti tugagan: keyingi modelga
        await new Promise(ok => setTimeout(ok, 700)); // biroz kutib qayta urinish
      } catch (e) { last = `${model}: ${e}`; }
    }
  }
  console.error("Gemini xatosi:", last);
  const busy = /429|quota|limit|overload|unavailable|503/i.test(last);
  return res.status(busy ? 429 : 502).json({ error: busy ? "Limitga yetildi, birozdan so'ng urinib ko'ring" : "Sun'iy intellekt javob bermadi", detail: last });
};
