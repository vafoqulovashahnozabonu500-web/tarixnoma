# Tarixnoma — O'zbekiston tarixi bo'yicha chatbot

Muallif: Vafoqulova Shahnozabonu

## Qanday ishlaydi
1. **Sahifa (index.html)** — chat oynasi, 14 ta davr lentasi (tosh davridan mustaqillikkacha), 12 ta alloma, "Fakt yoki afsona?" o'yini, viktorina.
2. **Sun'iy intellekt** — savol `api/chat.js` orqali Google Gemini'ga boradi. Unga qat'iy ko'rsatma berilgan: faqat ilmiy manbalarga tayanish, sana va faktlarni to'qimaslik, munozarali masalalarda xolis bo'lish, hech bir xalq yoki dinni kamsitmaslik, bugungi siyosatga baho bermaslik.
3. **Ishonchlilik belgisi** — har javob ostida: "Ilmiy jihatdan aniq", "Olimlar orasida munozarali", "Afsona yoki rivoyat" yoki "Aralash".
4. **Oflayn rejim** — sun'iy intellekt ulanmasa ham ichki bazadan (davrlar va allomalar) javob beradi.

## Internetga joylash (oldingi chatbotlar kabi)
1. GitHub'da yangi repozitoriy `tarixnoma` → `index.html`, `package.json`, `api/chat.js` ni yuklang.
2. Vercel → Add New → Project → `tarixnoma` → Import.
3. Environment Variables: `GEMINI_API_KEY` = Gemini kalitingiz → Deploy.
4. Chat tepasida "Sun'iy intellekt ulangan" chiqsa, hammasi ishlayapti.
