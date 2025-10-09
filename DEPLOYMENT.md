# دليل النشر
# Deployment Guide

## 🚀 النشر على Vercel (موصى به)

### الخطوات:

1. **تسجيل الدخول إلى Vercel**
   ```bash
   npm i -g vercel
   vercel login
   ```

2. **ربط المشروع**
   ```bash
   vercel
   ```

3. **إضافة متغيرات البيئة في Vercel Dashboard**
   - اذهب إلى Project Settings > Environment Variables
   - أضف: `VITE_GEMINI_API_KEY`
   - أضف: `VITE_GEMINI_MODEL` (اختياري)

4. **النشر**
   ```bash
   vercel --prod
   ```

## 🌐 النشر على Netlify

### الخطوات:

1. **تثبيت Netlify CLI**
   ```bash
   npm i -g netlify-cli
   ```

2. **ربط المشروع**
   ```bash
   netlify init
   ```

3. **إضافة متغيرات البيئة**
   ```bash
   netlify env:set VITE_GEMINI_API_KEY your_key_here
   ```

4. **النشر**
   ```bash
   netlify deploy --prod
   ```

## ⚙️ إعدادات Build

- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Node Version:** 18+

## 🔒 الأمان في الإنتاج

⚠️ **مهم جداً:**
- مفتاح API الحالي مكشوف في Frontend
- **للإنتاج الفعلي:** أنشئ Backend Proxy
- استخدم Rate Limiting
- راقب الاستخدام

## 📊 Monitoring

- أضف Google Analytics
- استخدم Sentry للأخطاء
- راقب أداء Gemini API



