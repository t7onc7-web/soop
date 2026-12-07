# أوتو بارت (AutoPart) — متجر قطع غيار السيارات

متجر إلكتروني لبيع قطع غيار السيارات بتصميم عربي متجاوب (`RTL`) مع بوابة تحقق إلزامية من الموقع الجغرافي (`GPS`) داخل جمهورية العراق ولوحة إدارة للمنتجات والطلبات وسجلات الزوار.

---

## الطريقة الأولى: الرفع والنشر المباشر كموقع على GitHub Pages

تم تجهيز المشروع للعمل تلقائياً كموقع ثابت على **GitHub Pages** عبر ملف النشر `.github/workflows/deploy.yml`.

### خطوات الرفع على GitHub:
1. أنشئ مستودعاً جديداً (Repository) على حسابك في **GitHub**.
2. ارفع جميع ملفات المشروع إلى الفرع الرئيسي (`main` أو `master`):
   ```bash
   git init
   git add .
   git commit -m "Initial commit: AutoPart store"
   git branch -M main
   git remote add origin https://github.com/USERNAME/REPO_NAME.git
   git push -u origin main
   ```
3. داخل المستودع على GitHub انتقل إلى:
   **Settings** ← **Pages** ← **Build and deployment** ← **Source** واختر **GitHub Actions**.
4. سيعمل النشر تلقائياً خلال دقيقة واحدة وسيظهر رابط موقعك على الصيغة:
   `https://USERNAME.github.io/REPO_NAME/`

> ملاحظة: بوابة التحقق من GPS (`navigator.geolocation`) تعمل على روابط `HTTPS` مثل `github.io` أو `localhost`. في وضع GitHub Pages الثابت يتم التحقق من الموقع داخل العراق وحفظ تعديلات المتجر والطلبات محلياً في المتصفح (`localStorage`).

---

## الطريقة الثانية: التشغيل الكامل مع السيرفر (Node.js / Express)

إذا أردت مشاركة قاعدة البيانات (`data/store.json`) مركزياً بين جميع الزوار ولوحة الإدارة على سيرفر (مثل Render أو Railway أو VPS):

```bash
npm install
npm run build
NODE_ENV=production npm start
```

### متغيرات البيئة الاختيارية (`.env`):
راجع الملف `.env.example` لضبط `PORT` أو `ADMIN_PASSCODE` أو `SESSION_SECRET` عند التشغيل على سيرفر Node.js.
