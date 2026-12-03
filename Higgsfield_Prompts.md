# دليل إنتاج الفيديو وتفعيل تسلسل الإطارات (Higgsfield / Kling / Runway)

الصفحة تعمل حالياً فوراً باستخدام **5 مشاهد استوديو مولّدة بالذكاء الاصطناعي** في مجلد `assets/` مع محرك Canvas ناعم (Cross-dissolve + Depth Zoom + Particles).
إذا أردت ترقية الأنيميشن إلى **فيديو متواصل من 150 إطاراً** (مثل موقع Grid Nine Coffee تماماً)، اتبع الخطوات التالية:

---

## 1. برومبتات المراحل (Start / End Frame Prompts)

استخدم صور `assets/stage-1.jpg` إلى `assets/stage-5.jpg` كـ **Start Frame** و **End Frame** في Higgsfield أو Kling:

1. **الانتقال 1 -> 2 (فتح المفصل المغناطيسي):**
   - Start: `assets/stage-1.jpg` | End: `assets/stage-2.jpg`
   - Prompt:
     `Slow cinematic macro product shot on pure #000000 black void, the round gunmetal AMOLED watch dial smoothly flips open upward on its precision magnetic hinge, revealing the internal charging bay with two black TWS earbuds inside. Smooth continuous camera push-in, warm-amber rim lighting, 24fps.`

2. **الانتقال 2 -> 3 (انطلاق السماعات):**
   - Start: `assets/stage-2.jpg` | End: `assets/stage-3.jpg`
   - Prompt:
     `Continuous luxury studio shot on pure #000000 black background, the two sleek black TWS earbuds levitate smoothly upward out of the open smartwatch bay while subtle warm-amber acoustic light rings expand softly around them.`

3. **الانتقال 3 -> 4 (لقطة المكالمة الذكية):**
   - Start: `assets/stage-3.jpg` | End: `assets/stage-4.jpg`
   - Prompt:
     `Smooth orbital camera move into a dramatic macro close-up of the glowing round AMOLED screen displaying an incoming call UI ("Dear HainoTeko") with one TWS earbud floating in shallow depth of field, pure #000000 background.`

4. **الانتقال 4 -> 5 (اللقطة الختامية):**
   - Start: `assets/stage-4.jpg` | End: `assets/stage-5.jpg`
   - Prompt:
     `Smooth pull-back to a balanced symmetrical hero composition of the HainoTeko 2-in-1 gunmetal smartwatch with both TWS earbuds hovering above it, warm-amber rim lighting fading cleanly into pure #000000 black.`

---

## 2. استخراج الإطارات عبر FFmpeg

بعد دمج المقاطع في ملف واحد `watch_scroll.mp4`، نفّذ الأمر التالي لاستخراج 150 إطاراً بصيغة WebP:

```bash
mkdir frames
ffmpeg -i watch_scroll.mp4 -vf "fps=24,scale=1920:-2" -c:v libwebp -quality 82 frames/frame_%04d.webp
```

---

## 3. التفعيل في `app.js`

افتح ملف `app.js` وعدّل السطرين التاليين داخل `CONFIG`:

```js
useFrameSequence: true,
frameCount: 150, // عدد الإطارات المستخرجة فعلياً
```
