# IELTS Speaking Examiner

IELTS Speaking darajasini tekshiruvchi veb-ilova. Ko‘rinishi Claude ilovasiga o‘xshaydi. Texnologiyalar: **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + Google Gemini (`@google/genai`) + Prisma**.

```
Ovoz (mikrofon) → /api/stt (Gemini transkripsiya) → /api/exam/turn (imtihon oluvchi, FAQAT inglizcha)
                → /api/tts (Gemini TTS yoki brauzer speechSynthesis) → Ovoz + subtitr
```

## 1. Papkalar tuzilmasi

```
prisma/
  schema.prisma            # SQLite (mahalliy, standart)
  postgres/schema.prisma   # PostgreSQL varianti
src/
  app/
    layout.tsx, page.tsx, error.tsx, globals.css
    api/
      stt/route.ts          # ovoz → matn (rawTranscript, languageDetected, uzbekFragments, talaffuz bahosi)
      exam/turn/route.ts    # imtihon oluvchining keyingi replikasi + javob bahosi
      exam/report/route.ts  # yakuniy hisobot (4 mezon, umumiy band, Band 8+ namunalar)
      tts/route.ts          # matn → WAV (Gemini TTS), bo'lmasa { fallback: true }
      sessions/route.ts     # bazadagi sessiyalar + tizim holati
  lib/
    gemini.ts         # Gemini mijozi, qayta urinishlar, taym-autlar, zod → JSON sxemalar, PCM→WAV
    prompts.ts        # tizim promptlari, qat'iy "faqat inglizcha" qoidasi
    examiners.ts      # 2 ayol + 2 erkak imtihon oluvchi, voiceConfig
    exam-machine.ts   # IDLE → PART_1 → PART_2_PREP → PART_2_SPEAK → PART_3 → EVALUATION, taymerlar, Cue Card banki
    scoring.ts        # 0.5 ga yaxlitlash, IELTS umumiy band qoidasi, o'zbekcha aralashuv jarimasi
    offline.ts        # API kalitsiz demo rejim + o'zbekcha so'z aniqlagich
    rate-limit.ts, api.ts, db.ts, report-export.ts, types.ts
  hooks/
    useRecorder.ts    # MediaRecorder, to'lqin indikatori, pauza/davom, qayta yozish
    useTTS.ts         # Gemini TTS → brauzer zaxirasi, subtitr sinxronizatsiyasi
    useExam.ts        # client holat mashinasi, API chaqiruvlari, sessiyalar tarixi (localStorage)
    useCountdown.ts
  components/
    ExamApp.tsx, Sidebar.tsx, ExaminerPicker.tsx, ChatMessages.tsx, CueCardView.tsx,
    Composer.tsx, InsightsPanel.tsx, ReportView.tsx, ErrorBoundary.tsx, ui.tsx
```

## 2. Ishga tushirish

Talab: **Node.js 20.9+**.

```powershell
npm install
copy .env.example .env      # keyin GEMINI_API_KEY ni yozing
npm run db:push             # SQLite bazasini yaratadi (prisma/dev.db)
npm run dev                 # http://localhost:3000
```

Ishlab chiqarish uchun: `npm run build` va `npm start`.

### `.env` sozlamalari

| O‘zgaruvchi | Tavsif |
|---|---|
| `GEMINI_API_KEY` | https://aistudio.google.com/apikey dan olinadi. Faqat serverda ishlatiladi. Bo‘sh bo‘lsa ilova **oflayn demo** rejimida ishlaydi |
| `GEMINI_MODEL` | Imtihon oluvchi modeli (standart: `gemini-flash-latest`) |
| `GEMINI_STT_MODEL` | Transkripsiya modeli (masalan, `gemini-3.5-transcribe`) |
| `GEMINI_TTS_MODEL` | TTS modeli. Bo‘sh qoldirilsa, brauzer `speechSynthesis` ishlatiladi |
| `DATABASE_URL` | `file:./dev.db` (SQLite) yoki PostgreSQL URL |
| `RATE_LIMIT_PER_MINUTE`, `MAX_AUDIO_MB` | Cheklovlar |

> Model nomlari tez-tez yangilanadi. Joriy ro‘yxatni https://ai.google.dev/gemini-api/docs/models sahifasidan tekshirib, `.env` ga yozing.

### PostgreSQL

```powershell
# .env: DATABASE_URL="postgresql://user:pass@localhost:5432/ielts?schema=public"
npm run db:pg:generate
npm run db:pg:push
```

Baza ulanmagan bo‘lsa ham ilova ishlayveradi: sessiyalar tarixi brauzerning `localStorage` xotirasida saqlanadi, serverga yozish esa o‘tkazib yuboriladi.

## 3. Xavfsizlik va barqarorlik

- API kalit faqat serverda turadi (`NEXT_PUBLIC_` ishlatilmagan).
- Barcha API marshrutlarida `zod` tekshiruvi, IP bo‘yicha rate limit va audio hajmi/formati cheklovi bor.
- Gemini chaqiruvlarida taym-aut va eksponensial qayta urinish ishlatiladi. Noto‘g‘ri JSON kelsa ham qayta so‘raladi.
- Javob inglizcha bo‘lmasa, model qayta so‘raladi. Ikkinchi marta ham shunday bo‘lsa, xavfsiz inglizcha jumla qaytariladi.
- Xato chegaralari ikki darajada: `error.tsx` va `ErrorBoundary`.
- Mikrofon ruxsati berilmasa, javoblarni yozma kiritish mumkin.

## 4. Tekshiruv ro‘yxati

- [ ] `npm run typecheck` va `npm run build` xatosiz o‘tadi
- [ ] Kalitsiz: "oflayn demo" yorlig‘i chiqadi va imtihonni yozma javoblar bilan oxirigacha o‘tkazsa bo‘ladi
- [ ] Kalit bilan: mikrofon → transkripsiya → inglizcha savol → ovoz va subtitr ishlaydi
- [ ] O‘zbekcha gapirilganda ham javob inglizcha keladi, o‘ng panelda o‘zbekcha aralashuv ogohlantirishi chiqadi
- [ ] 2-qismda Cue Card, 60 soniyalik tayyorlanish taymeri va 2 daqiqalik gapirish taymeri ishlaydi (vaqt tugasa yozuv avtomatik yuboriladi)
- [ ] Yakunda hisobot chiqadi: 4 mezon, umumiy band, Band 8+ namunalar. JSON, Markdown va PDF (chop etish) eksporti ishlaydi
- [ ] Yorug‘/qorong‘i mavzu va mobil ko‘rinish to‘g‘ri ishlaydi
