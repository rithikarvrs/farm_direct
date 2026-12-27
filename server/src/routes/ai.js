import { Router } from 'express';
import fs from 'node:fs';
import { db } from '../config/database.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

// Educational reference guide used ONLY in clearly-labelled Demo Mode (never presented as real AI diagnosis)
const DEMO_GUIDES = [
  {
    keyword: 'blight',
    crop: 'Tomato / Potato (Demo Reference Example)',
    condition: 'Early Blight Pattern (Educational Demo)',
    symptoms: [
      'Concentric dark brown rings ("target-like" spots) on older lower leaves.',
      'Yellowing halo around leaf lesions.',
      'Premature leaf drop reducing fruit protection.',
    ],
    prevention: [
      'Rotate solanaceous crops every 2–3 seasons.',
      'Water at the soil base instead of overhead sprinkling.',
      'Space plants to maximize airflow and sunlight.',
    ],
    treatment: [
      'Prune and safely dispose of severely affected lower leaves.',
      'Consider organic copper-based or Trichoderma preventive sprays per local agri-extension guidance.',
      'Consult a certified plant pathologist before chemical applications.',
    ],
  },
  {
    keyword: 'curl',
    crop: 'Chilli / Tomato (Demo Reference Example)',
    condition: 'Leaf Curl Complex (Educational Demo)',
    symptoms: [
      'Upward or downward curling of young leaves.',
      'Thickened veins and stunted shoot tips.',
      'Often accompanied by whiteflies or thrips on leaf undersides.',
    ],
    prevention: [
      'Install yellow sticky traps early at canopy level.',
      'Maintain insect-proof mesh around nursery seedlings.',
      'Remove weeds around field borders that harbor vectors.',
    ],
    treatment: [
      'Spray diluted cold-pressed neem oil (3–5 ml/L) with mild soap emulsifier.',
      'Monitor vector populations weekly.',
      'Remove heavily stunted infected plants to prevent spread.',
    ],
  },
  {
    keyword: 'mildew',
    crop: 'Gourds / Cucurbits (Demo Reference Example)',
    condition: 'Powdery Mildew (Educational Demo)',
    symptoms: [
      'White, powdery fungal patches on upper leaf surfaces.',
      'Gradual browning and drying of older foliage.',
      'Reduced fruit sweetness and vigor.',
    ],
    prevention: [
      'Avoid overly dense planting and excessive nitrogen.',
      'Choose tolerant open-pollinated varieties where available.',
      'Ensure good morning sunlight across beds.',
    ],
    treatment: [
      'Remove heavily coated leaves to curb spore spread.',
      'Consult local Krishi Vigyan Kendra (KVK) for approved sulfur or bio-fungicide options.',
    ],
  },
];

async function runGeminiVision(filePath, mimeType, cropHint) {
  const imageBase64 = fs.readFileSync(filePath).toString('base64');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
  const prompt = `You are an agricultural extension assistant. Examine this plant leaf image${cropHint ? ` (user hint: ${cropHint})` : ''}.
Return strict JSON with keys:
- "condition": string (likely disease or "Appears Healthy" or "Unclear Image")
- "confidenceNote": string (brief qualitative note, never claim 100% certainty)
- "crop": string
- "symptoms": string[] (2-4 visible signs)
- "prevention": string[] (2-4 preventive steps)
- "treatment": string[] (2-4 safe general recommendations)
Respond ONLY with valid JSON.`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: imageBase64 } },
          ],
        },
      ],
    }),
  });
  if (!resp.ok) {
    throw new Error(`Gemini API returned ${resp.status}`);
  }
  const data = await resp.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = rawText.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
}

router.post(
  '/detect',
  requireAuth,
  uploadImage.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a plant leaf image.' });
    }
    const cropHint = String(req.body.cropHint || '').trim();
    const imageUrl = `/uploads/${req.file.filename}`;
    const disclaimer =
      'Preliminary educational guidance only. Always verify crop health diagnoses with your local agricultural extension officer or Krishi Vigyan Kendra (KVK) before applying chemical treatments.';

    let analysis;
    let isDemoMode = true;
    let engine = 'Labeled Demo Mode (No GEMINI_API_KEY configured)';

    if (env.geminiApiKey) {
      try {
        analysis = await runGeminiVision(req.file.path, req.file.mimetype, cropHint);
        isDemoMode = false;
        engine = 'Gemini 1.5 Flash Vision API';
      } catch (err) {
        console.warn('[AI Detect] Live Gemini API failed, switching to clearly labelled demo mode:', err.message);
        engine = `Labeled Demo Mode (Live API unavailable: ${err.message})`;
      }
    }

    if (!analysis) {
      // Deterministic educational reference based on user's optional hint or first reference card (NEVER random!)
      const lower = `${cropHint} ${req.file.originalname}`.toLowerCase();
      const matched = DEMO_GUIDES.find((g) => lower.includes(g.keyword)) || DEMO_GUIDES[0];
      analysis = {
        crop: cropHint || matched.crop,
        condition: matched.condition,
        confidenceNote:
          'NOT an AI image prediction — server is running in Demo Mode without a configured AI vision key. Showing a structured educational reference example.',
        symptoms: matched.symptoms,
        prevention: matched.prevention,
        treatment: matched.treatment,
      };
    }

    const report = await db.insert('diseaseReports', {
      userId: req.user.id,
      userName: req.user.name,
      imageUrl,
      cropHint,
      isDemoMode,
      engine,
      ...analysis,
      disclaimer,
    });

    await db.logActivity(
      req.user.id,
      req.user.name,
      'AI_LEAF_CHECK',
      `${isDemoMode ? '[DEMO]' : '[LIVE]'} ${analysis.condition}`
    );

    res.status(201).json({ report });
  })
);

router.get(
  '/history',
  requireAuth,
  asyncHandler(async (req, res) => {
    const reports = await db.list('diseaseReports', { userId: req.user.id });
    res.json({ reports });
  })
);

router.delete(
  '/history/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await db.findById('diseaseReports', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Report not found.' });
    if (existing.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not allowed.' });
    }
    await db.remove('diseaseReports', existing.id);
    res.json({ deleted: true });
  })
);

export default router;
