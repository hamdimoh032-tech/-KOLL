# چني — رحلة حب سينمائية ثلاثية الأبعاد

تجربة ويب تفاعلية ثلاثية الأبعاد باللغة العربية (RTL) مبنية باستخدام **Three.js** و **GSAP** و **React** و **TypeScript**، وتضم 5 عوالم سينمائية متصلة مع مؤثرات صوتية تفاعلية مولّدة برمجياً عبر **Web Audio API** (دون الاعتماد على ملفات خارجية).

## التشغيل محلياً (Running Locally)

1. تأكد من تثبيت **Node.js** (الإصدار 18 أو أحدث).
2. ثبّت الحزم المطلوبة:
   ```bash
   npm install
   ```
3. شغّل خادم التطوير:
   ```bash
   npm run dev
   ```
4. افتح المتصفح على: `http://localhost:3000`

لإنشاء نسخة الإنتاج:
```bash
npm run build
```

## النشر المجاني على الإنترنت (Free Online Hosting)

يمكنك نشر الموقع مجاناً في دقائق عبر إحدى المنصات التالية (جميعها تدعم مشاريع Vite + React مجاناً مع شهادة HTTPS):

1. **Vercel** (الأسهل):
   - ارفع المشروع إلى مستودع GitHub.
   - سجّل الدخول إلى [vercel.com](https://vercel.com) واختر **Add New Project** ثم اختر المستودع.
   - الإعدادات التلقائية: Build Command `npm run build` و Output Directory `dist`.
   - اضغط **Deploy** لتحصل على رابط مباشر ومجاني.

2. **Netlify**:
   - ادخل إلى [netlify.com](https://netlify.com) واختر **Add new site -> Import an existing project** (أو اسحب مجلد `dist` بعد تشغيل `npm run build` إلى Netlify Drop).

3. **Cloudflare Pages** أو **GitHub Pages**:
   - نفّذ `npm run build` وارفع محتويات مجلد `dist` إلى الاستضافة المجانية.
