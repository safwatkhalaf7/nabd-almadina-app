// =================================================================================
// ||                                                                             ||
// ||    خادم "نبض المدينة" - نسخة معدلة للعمل على Vercel Serverless Functions     ||
// ||                                                                             ||
// =================================================================================

const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');
const helmet = require('helmet');
const { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } = require('@google/generative-ai');

// تهيئة تطبيق Express
const app = express();

// ✨ تعديل Vercel: قراءة مفاتيح API من متغيرات البيئة (Environment Variables)
// ستقوم بإضافة هذه المفاتيح في إعدادات مشروعك على موقع Vercel
const ORS_API_KEY = process.env.ORS_API_KEY;
const GOOGLE_AI_API_KEY = process.env.GOOGLE_AI_API_KEY;
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

let genAI;
if (GOOGLE_AI_API_KEY) {
    genAI = new GoogleGenerativeAI(GOOGLE_AI_API_KEY);
}

// Middlewares
app.use(helmet());
app.use(cors({ origin: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));


// ---------------------------------------------------------------------------------
// #region 3. نقاط النهاية (API Endpoints) - (تبقى كما هي بدون تغيير)
// ---------------------------------------------------------------------------------

// نقطة نهاية للمساعد الذكي "نبض"
app.post('/api/ask-nabd', async (req, res) => {
    if (!genAI) {
        return res.status(500).json({ error: 'Server configuration error: Google AI API key is not configured.' });
    }
    const { prompt } = req.body;
    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required.' });
    }
    console.log(`🧠 [AI Query] - Receiving prompt: "${prompt}"`);
    try {
        const safetySettings = [
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        ];
        
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash", safetySettings });
        const fullPrompt = `You are 'Nabd', an expert urban analyst for cities in Egypt. Your answers should be in Arabic. Be helpful, insightful, and concise. User's question: "${prompt}"`;
        const result = await model.generateContent(fullPrompt);
        const text = result.response.text();
        console.log(`🤖 [AI Response] - Sending reply.`);
        res.status(200).json({ reply: text });

    } catch (error) {
        console.error('❌ Google AI API request failed:', error);
        if (error.message && error.message.includes('SAFETY')) {
            return res.status(200).json({ reply: "عفواً، لا يمكنني الإجابة على هذا السؤال لأنه قد يخالف سياسات المحتوى." });
        }
        res.status(502).json({ error: 'Failed to get a response from the AI model.', details: error.message });
    }
});

// نقطة نهاية "رؤية نبض" لتحليل صور الشوارع
app.post('/api/nabd-vision', async (req, res) => {
    if (!genAI) {
        return res.status(500).json({ error: 'Server configuration error: Google AI API key is not configured.' });
    }
    const { lat, lng } = req.body;
    if (!lat || !lng) {
        return res.status(400).json({ error: 'Latitude and longitude are required.' });
    }

    console.log(`👁️ [Nabd Vision] - Analyzing location: ${lat}, ${lng}`);
    const imageUrl = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${lat},${lng}&fov=90&heading=235&pitch=10&key=${GOOGLE_MAPS_API_KEY}`;
    
    try {
        const imageMetaResponse = await fetch(`https://maps.googleapis.com/maps/api/streetview/metadata?location=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`);
        const meta = await imageMetaResponse.json();
        if (meta.status === 'ZERO_RESULTS') {
            return res.status(404).json({ error: 'عذراً، لا تتوفر صور "التجوّل الافتراضي" لهذا الموقع.' });
        }

        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt = "أنت خبير في التحليل الحضري. قم بتحليل صورة الشارع هذه من مصر. صف طابع الشارع (تجاري، سكني، هادئ، مزدحم)، جودة الأرصفة والمساحات العامة، مدى ملاءمته للمشاة، وأي ملاحظات إيجابية أو سلبية حول البيئة العمرانية. يجب أن تكون إجابتك باللغة العربية وفي نقاط واضحة.";
        
        const imageResponse = await fetch(imageUrl);
        const imageBuffer = await imageResponse.buffer();

        const result = await model.generateContent([prompt, { inlineData: { data: imageBuffer.toString("base64"), mimeType: "image/jpeg" } }]);
        const analysis = result.response.text();

        console.log(`✅ [Nabd Vision] - Analysis complete.`);
        res.status(200).json({ analysis, imageUrl });
        
    } catch (error) {
        console.error('❌ Nabd Vision failed:', error);
        res.status(502).json({ error: 'Failed to get a visual analysis from the AI model.', details: error.message });
    }
});

// نقطة نهاية التحليل التنبؤي
app.post('/api/predict-growth', async (req, res) => {
    if (!genAI) {
        return res.status(500).json({ error: 'Server configuration error: Google AI API key is not configured.' });
    }
    const { analysis } = req.body;
    if (!analysis || !analysis.score) {
        return res.status(400).json({ error: 'Analysis data is required.' });
    }
    console.log(`📈 [Predictive] - Predicting growth for area with score: ${analysis.score}`);
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const serviceSummary = analysis.services.map(s => s.name).join(', ');
        const prompt = `
            أنت خبير في التنمية الحضرية والاستثمار العقاري في مصر.
            لقد قمت بتحليل منطقة وحصلت على النتائج التالية:
            - مؤشر جودة الحياة الحالي: ${analysis.score} من 100.
            - نسبة المساحات الخضراء: ${analysis.greenSpaceRatio}%.
            - الخدمات التي تم تحليلها: ${serviceSummary}.
            - تفاصيل مؤشرات الفئات (من 100): ${JSON.stringify(analysis.radarChartData.datasets[0].data)}، بالتوافق مع الفئات: ${JSON.stringify(analysis.radarChartData.labels)}.

            بناءً على هذه البيانات فقط، قم بما يلي:
            1.  أعطِ "مؤشر نمو مستقبلي" على مقياس من 1 إلى 10 (مثال: 7/10).
            2.  اكتب تبريراً موجزاً لهذا التقييم في جملة أو جملتين، مع التركيز على نقاط القوة التي تدعم النمو أو نقاط الضعف التي قد تعيقه.
            
            يجب أن تكون إجابتك بصيغة JSON بالضبط هكذا:
            {
              "score": "string",
              "justification": "string"
            }
        `;

        const result = await model.generateContent(prompt);
        const text = result.response.text().replace('```json', '').replace('```', '').trim();
        const prediction = JSON.parse(text);

        console.log(`✅ [Predictive] - Prediction complete.`);
        res.status(200).json(prediction);

    } catch (error) {
        console.error('❌ Predictive Analysis failed:', error);
        res.status(502).json({ error: 'Failed to get a prediction from the AI model.', details: error.message });
    }
});


// نقطة النهاية لـ Overpass API
app.post('/api/overpass', async (req, res) => {
    const overpassQuery = req.body.query;
    if (!overpassQuery) {
        return res.status(400).json({ error: 'Query is required.' });
    }
    try {
        const response = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            body: `data=${encodeURIComponent(overpassQuery)}`,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' }
        });
        if (!response.ok) throw new Error(`Overpass API responded with status ${response.status}`);
        const data = await response.json();
        res.status(200).json(data);
    } catch (error) {
        console.error('❌ Overpass API request failed:', error.message);
        res.status(502).json({ error: 'Failed to fetch data from Overpass API.', details: error.message });
    }
});

// نقطة النهاية لـ OpenRouteService (Isochrones)
app.post('/api/ors/isochrones', async (req, res) => {
    if (!ORS_API_KEY) {
        return res.status(500).json({ error: 'Server configuration error: Missing API key.' });
    }
    const { locations, range, travelMode } = req.body;
    if (!locations || !range || !travelMode) {
        return res.status(400).json({ error: 'Missing required parameters: locations, range, travelMode.' });
    }
    try {
        const orsRequestBody = { locations: [locations], range: [range * 60], attributes: ["area"], range_type: "time" };
        const response = await fetch(`https://api.openrouteservice.org/v2/isochrones/${travelMode}`, {
            method: 'POST',
            body: JSON.stringify(orsRequestBody),
            headers: { 'Authorization': ORS_API_KEY, 'Content-Type': 'application/json' }
        });
        if (!response.ok) {
            const errorBody = await response.json();
            throw new Error(`ORS API responded with status ${response.status}: ${errorBody.error.message}`);
        }
        const data = await response.json();
        res.status(200).json(data);
    } catch (error) {
        console.error('❌ ORS API request failed:', error.message);
        res.status(502).json({ error: 'Failed to fetch data from ORS API.', details: error.message });
    }
});

// نقطة نهاية البحث عن العناوين
app.get('/api/ors/geocode', async (req, res) => {
    if (!ORS_API_KEY) {
        return res.status(500).json({ error: 'Server configuration error: Missing API key.' });
    }
    const { text, lat, lon } = req.query; 
    if (!text) {
        return res.status(400).json({ error: 'Query parameter "text" is required.' });
    }
    let apiUrl = `https://api.openrouteservice.org/geocode/search?api_key=${ORS_API_KEY}&text=${encodeURIComponent(text)}`;
    if (lat && lon) {
        apiUrl += `&focus.point.lat=${lat}&focus.point.lon=${lon}`;
    }
    apiUrl += `&boundary.country=EGY`;
    try {
        const response = await fetch(apiUrl);
        if (!response.ok) {
            const errorBody = await response.json();
            throw new Error(`ORS API responded with status ${response.status}: ${errorBody.error?.message || 'Unknown error'}`);
        }
        const data = await response.json();
        res.status(200).json(data);
    } catch(error) {
        console.error('❌ ORS Geocode request failed:', error.message);
        res.status(502).json({ error: 'Failed to fetch geocoding data from ORS API.', details: error.message });
    }
});

// نقطة النهاية لرسم المسارات (Directions)
app.post('/api/ors/directions', async (req, res) => {
    if (!ORS_API_KEY) {
        return res.status(500).json({ error: 'Server configuration error: Missing API key.' });
    }
    const { start, end, travelMode } = req.body;
    if (!start || !end || !travelMode) {
        return res.status(400).json({ error: 'Missing required parameters: start, end, travelMode.' });
    }
    try {
        const response = await fetch(`https://api.openrouteservice.org/v2/directions/${travelMode}/geojson`, {
            method: 'POST',
            body: JSON.stringify({ coordinates: [start, end] }),
            headers: {
                'Authorization': ORS_API_KEY,
                'Content-Type': 'application/json'
            }
        });
        if (!response.ok) {
            const errorBody = await response.json();
            throw new Error(`ORS API responded with status ${response.status}: ${errorBody.error.message}`);
        }
        const data = await response.json();
        res.status(200).json(data);
    } catch(error) {
        console.error('❌ ORS Directions request failed:', error.message);
        res.status(502).json({ error: 'Failed to fetch directions data from ORS API.', details: error.message });
    }
});

// #endregion

// ✨ تعديل Vercel: تصدير تطبيق Express ليعمل كـ Serverless Function
module.exports = app;