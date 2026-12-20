# IELTS Exam — Speaking, Writing, Reading

IELTS darajasini tekshiruvchi veb-ilova: Speaking (ovozli imtihon oluvchi), Writing (Task 1 va Task 2, AI baholash) va Reading (matnlar va avtomatik ball). Interfeys 3 tilda: o‘zbek, ingliz, rus. Ko‘rinishi Claude ilovasiga o‘xshaydi. Texnologiyalar: **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + Google Gemini (`@google/genai`) + Prisma**.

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
npm run db:migrate          # PostgreSQL jadvallarini yaratadi (DATABASE_URL kerak)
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
| `DATABASE_URL` | PostgreSQL pooled ulanishi (Vercel/Neon avtomatik beradi) |
| `DATABASE_URL_UNPOOLED` | To'g'ridan-to'g'ri ulanish, migratsiyalar uchun (Vercel/Neon avtomatik beradi) |
| `RATE_LIMIT_PER_MINUTE`, `MAX_AUDIO_MB` | Cheklovlar |
| `JWT_SECRET` | **Majburiy (production).** Kamida 32 belgili tasodifiy matn |
| `ADMIN_EMAILS` | Doim ADMIN bo'ladigan emaillar (vergul bilan). Ro'yxatdan o'tishda va har kirishda tekshiriladi |
| `FREE_EXAMS_PER_DAY` | Oddiy foydalanuvchi uchun kunlik limit (0 = cheksiz) |
| `COOKIE_SECURE` | `true`/`false`. Bo'sh qoldirilsa HTTPS bo'yicha aniqlanadi |

> Model nomlari tez-tez yangilanadi. Joriy ro‘yxatni https://ai.google.dev/gemini-api/docs/models sahifasidan tekshirib, `.env` ga yozing.

### Vercel'ga joylash (baza ham Vercel'da)

1. [vercel.com/new](https://vercel.com/new) da GitHub'dagi `IELTS-EXAM` reposini import qiling.
2. Loyiha ichida **Storage → Create Database → Neon (Serverless Postgres)** ni tanlang, bepul tarifni oling va loyihaga ulang (Connect Project). Vercel `DATABASE_URL` va `DATABASE_URL_UNPOOLED` ni o'zi qo'shadi.
3. **Settings → Environment Variables** ga qo'shing: `JWT_SECRET` (majburiy), `ADMIN_EMAILS`, `GEMINI_API_KEY` (ixtiyoriy).
4. **Deployments → Redeploy**. Build paytida `scripts/migrate.mjs` jadvallarni avtomatik yaratadi (`prisma migrate deploy`).
5. Saytni ochib, `ADMIN_EMAILS` dagi email bilan ro'yxatdan o'ting.

Kompyuterda o'sha bazadan foydalanish: `npx vercel link` va `npx vercel env pull .env`.
Bazasiz tez sinash uchun SQLite varianti bor: `.env` da `DATABASE_URL="file:./dev.db"`, so'ng `npm run db:sqlite:generate && npm run db:sqlite:push`.

Sxema o'zgarsa: `npm run db:migrate:dev -- --name nom` yangi migratsiya yaratadi.

Baza ulanmagan bo‘lsa ham ilova ishlayveradi: sessiyalar tarixi brauzerning `localStorage` xotirasida saqlanadi, serverga yozish esa o‘tkazib yuboriladi.

## Autentifikatsiya va avtorizatsiya

[custom-auth](https://github.com/GamalSamadov/custom-auth) namunasi asosida qilingan, lekin alohida backend o'rniga Next.js API marshrutlari ichiga qurilgan.

- **Ro'yxatdan o'tish va kirish:** `/register`, `/login`. Parol **argon2** bilan xeshlanadi va kamida 8 belgi, harf va raqamdan iborat bo'lishi kerak.
- **Tokenlar (JWT, `jose`):** access token 15 daqiqa, refresh token 7 kun amal qiladi. Ikkalasi ham **httpOnly** cookie'da saqlanadi, shuning uchun JavaScript ularni o'qiy olmaydi. Access token tugasa, brauzer kodi (`authFetch`) va `proxy.ts` uni jimgina yangilaydi.
- **Chiqish:** `tokenVersion` oshiriladi, natijada barcha qurilmalardagi refresh tokenlar bekor bo'ladi.
- **Rollar:** `USER`, `PREMIUM`, `MANAGER`, `ADMIN`. Rollar har bir so'rovda bazadan o'qiladi, shuning uchun o'zgarish darhol kuchga kiradi.

| Rol | Ruxsatlar |
|---|---|
| USER | Kuniga jami `FREE_EXAMS_PER_DAY` ta Speaking yoki Writing (standart: 3), Reading cheksiz, faqat o'z natijalari |
| PREMIUM | Cheksiz Speaking va Writing, AI yaratgan Reading matnlari |
| MANAGER | Cheksiz imtihon, `/manager`: barcha natijalar statistikasi |
| ADMIN | Hammasi, `/admin`: foydalanuvchilar, rollarni berish/olish, o'chirish |

- **Birinchi ro'yxatdan o'tgan foydalanuvchi avtomatik ADMIN bo'ladi.** `ADMIN_EMAILS` ro'yxatidagi emaillar ham ADMIN bo'ladi.
- **Himoya qatlamlari:** `src/proxy.ts` sahifalarga kirishni tekshiradi, `protectPage()` server sahifalarida rollarni tekshiradi, `requireUser()` esa har bir API marshrutida ishlaydi. Imtihon sessiyasi faqat egasiga ochiq.

| Endpoint | Tavsif |
|---|---|
| `POST /api/auth/register` | `{ email, password, name? }` |
| `POST /api/auth/login` | `{ email, password }` |
| `POST /api/auth/refresh` | refresh cookie orqali yangi tokenlar |
| `POST /api/auth/logout` | chiqish |
| `GET /api/auth/me` | profil va bugungi limit |
| `GET /api/admin/users`, `PATCH`/`DELETE /api/admin/users/:id` | ADMIN |
| `GET /api/manager/stats` | MANAGER / ADMIN |

Server bo'lmagan mijozlar `Authorization: Bearer <accessToken>` sarlavhasidan ham foydalanishi mumkin.

## Bo‘limlar

- **Speaking** (`/`): har sessiyada tasodifiy reja — Part 1 uchun 26 mavzudan 3 tasi, 42 ta Cue Card va ularning Part 3 savollari (`src/lib/content/speaking-bank.ts`). Yaqinda tushgan kartalar takrorlanmaydi. 12 ta imtihon oluvchi (`src/lib/examiners.ts`).
- **Writing** (`/writing`): 12 ta Task 1 grafik/jadval (SVG) va 32 ta Task 2 mavzu (`src/lib/content/writing-bank.ts`). Taymer, so‘z sanagich, qoralama avtomatik saqlanadi. `/api/writing/evaluate` — 4 rasmiy mezon, xatolar tuzatilishi va Band 8+ namuna (kalitsiz — oflayn taxmin).
- **Reading** (`/reading`): 6 ta asl akademik matn, har birida 12 savol (True/False/Not Given, test, bo‘sh joy to‘ldirish). Javoblar faqat serverda tekshiriladi. Premium foydalanuvchilar `/api/reading/generate` orqali AI yaratgan yangi matn oladi.
- **Tillar:** `lang` cookie (uz/en/ru), matnlar `src/lib/i18n/messages.ts` da. AI izohlari ham tanlangan tilda yoziladi, imtihon mazmuni esa inglizcha qoladi.

## 3. Xavfsizlik va barqarorlik

- API kalit faqat serverda turadi (`NEXT_PUBLIC_` ishlatilmagan).
- Barcha API marshrutlarida `zod` tekshiruvi, IP bo‘yicha rate limit va audio hajmi/formati cheklovi bor.
- Gemini chaqiruvlarida taym-aut va eksponensial qayta urinish ishlatiladi. Noto‘g‘ri JSON kelsa ham qayta so‘raladi.
- Javob inglizcha bo‘lmasa, model qayta so‘raladi. Ikkinchi marta ham shunday bo‘lsa, xavfsiz inglizcha jumla qaytariladi.
- Xato chegaralari ikki darajada: `error.tsx` va `ErrorBoundary`.
- Mikrofon ruxsati berilmasa, javoblarni yozma kiritish mumkin.

## 4. Tekshiruv ro‘yxati

- [ ] `npm run typecheck` va `npm run build` xatosiz o‘tadi
- [ ] Kirmagan holda `/` → `/login` ga yo‘naltiradi; birinchi ro‘yxatdan o‘tgan foydalanuvchi ADMIN bo‘ladi
- [ ] Oddiy foydalanuvchi `/admin` ni ocholmaydi (404), 3 ta imtihondan keyin limit xabari chiqadi
- [ ] Kalitsiz: "oflayn demo" yorlig‘i chiqadi va imtihonni yozma javoblar bilan oxirigacha o‘tkazsa bo‘ladi
- [ ] Kalit bilan: mikrofon → transkripsiya → inglizcha savol → ovoz va subtitr ishlaydi
- [ ] O‘zbekcha gapirilganda ham javob inglizcha keladi, o‘ng panelda o‘zbekcha aralashuv ogohlantirishi chiqadi
- [ ] 2-qismda Cue Card, 60 soniyalik tayyorlanish taymeri va 2 daqiqalik gapirish taymeri ishlaydi (vaqt tugasa yozuv avtomatik yuboriladi)
- [ ] Yakunda hisobot chiqadi: 4 mezon, umumiy band, Band 8+ namunalar. JSON, Markdown va PDF (chop etish) eksporti ishlaydi
- [ ] Yorug‘/qorong‘i mavzu va mobil ko‘rinish to‘g‘ri ishlaydi
