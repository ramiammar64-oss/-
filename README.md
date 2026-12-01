# استبانة تقويم سياسات التعلم الرقمي (CIPP)

## تشغيل محلي
1. `npm install`
2. انسخ `.env.example` إلى `.env.local` واضبط القيم المطلوبة.
3. `npm run dev`

## إعداد ربط Google Forms على Vercel
من مشروع Vercel افتح **Settings → Environment Variables** وأضف: 

- `GOOGLE_FORM_RESPONDER_ID`: معرّف الاستجابة العام أو رابط المشاركة الكامل من Google Forms. القيمة المعتمدة لهذا المشروع: `1FAIpQLSd0njOS_nrSS2lhWMWbmZguwQgGdEgZKzBeVMaPKe06Yv4gSQ`.
- `VITE_GOOGLE_FORM_RESPONDER_ID`: نفس المعرّف `1FAIpQLSd0njOS_nrSS2lhWMWbmZguwQgGdEgZKzBeVMaPKe06Yv4gSQ`. اختياري للواجهة، ويوجد الآن fallback داخل الكود.
- `GOOGLE_FORM_ID` و`VITE_GOOGLE_FORM_ID`: اختياريان؛ معرّف رابط التحرير وليس رابط الاستجابة.

ضع المتغيرات في **Production** (وأيضاً Preview إن رغبت)، ثم نفّذ **Redeploy** بعد حفظها.

يمكن اختبار إعداد الخادم بفتح: `/api/google-form/status` على رابط الموقع. إذا لم يكن الربط صحيحاً، يعرض endpoint رسالة تشخيصية بدلاً من إخفاء سبب المشكلة.

لا تضع مفاتيح أو أسرار في متغيرات `VITE_` لأنها تُضمّن في كود المتصفح.


تم تضمين معرّف نموذج الاستجابة العام في الكود كقيمة افتراضية؛ ومع ذلك يوصى بإضافة المتغيرين أعلاه في Vercel لضمان وضوح إعدادات الإنتاج.
