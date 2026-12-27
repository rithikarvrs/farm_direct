import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { env } from '../config/env.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = Router();

// WMO Weather Code descriptions
const WMO_LABELS = {
  0: 'Clear Sky',
  1: 'Mainly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast',
  45: 'Foggy',
  51: 'Light Drizzle',
  61: 'Light Rain',
  63: 'Moderate Rain',
  65: 'Heavy Rain',
  80: 'Rain Showers',
  95: 'Thunderstorm',
};

function buildFarmingAdvice(temp, humidity, rainChance, windSpeed) {
  const tips = [];
  if (rainChance >= 60) {
    tips.push('High rain probability: postpone foliar sprays and ensure field drainage channels are clear.');
  } else if (rainChance <= 20 && temp >= 32) {
    tips.push('Hot & dry conditions: irrigate early morning or late evening and consider organic mulching.');
  }
  if (humidity >= 80) {
    tips.push('High humidity increases fungal risk — inspect lower leaves for spots or powdery growth.');
  }
  if (windSpeed >= 25) {
    tips.push('Strong winds forecast: avoid pesticide/neem spraying and stake tall vegetable plants.');
  }
  if (!tips.length) {
    tips.push('Moderate weather conditions — suitable for routine weeding, transplanting, and soil care.');
  }
  return tips;
}

router.get(
  '/weather',
  asyncHandler(async (req, res) => {
    const city = String(req.query.city || 'Coimbatore').trim();

    // Try real free Open-Meteo API first (or OpenWeatherMap if key configured)
    if (env.openWeatherApiKey) {
      try {
        const owRes = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${encodeURIComponent(env.openWeatherApiKey)}`
        );
        if (owRes.ok) {
          const d = await owRes.json();
          const temp = Math.round(d.main.temp);
          const humidity = d.main.humidity;
          const windSpeed = Math.round((d.wind?.speed || 0) * 3.6);
          const rainChance = d.weather?.[0]?.main?.toLowerCase().includes('rain') ? 75 : 20;
          return res.json({
            isSample: false,
            source: 'OpenWeatherMap Live API',
            updatedAt: new Date().toISOString(),
            location: `${d.name}, ${d.sys?.country || ''}`,
            current: {
              temperature: temp,
              humidity,
              windSpeed,
              condition: d.weather?.[0]?.description || 'Clear',
              rainChance,
            },
            alerts: rainChance >= 70 ? ['Rain alert: protect harvested produce and delay spraying.'] : [],
            farmingTips: buildFarmingAdvice(temp, humidity, rainChance, windSpeed),
            forecast: [],
          });
        }
      } catch (err) {
        console.warn('[Weather] OpenWeatherMap failed:', err.message);
      }
    }

    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&format=json`
      );
      if (geoRes.ok) {
        const geo = await geoRes.json();
        const place = geo?.results?.[0];
        if (place) {
          const wRes = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`
          );
          if (wRes.ok) {
            const w = await wRes.json();
            const temp = Math.round(w.current.temperature_2m);
            const humidity = Math.round(w.current.relative_humidity_2m);
            const windSpeed = Math.round(w.current.wind_speed_10m);
            const rainChance = w.daily?.precipitation_probability_max?.[0] ?? 0;
            const forecast = (w.daily?.time || []).map((date, i) => ({
              date,
              maxTemp: Math.round(w.daily.temperature_2m_max[i]),
              minTemp: Math.round(w.daily.temperature_2m_min[i]),
              rainChance: w.daily.precipitation_probability_max[i] ?? 0,
              condition: WMO_LABELS[w.daily.weather_code[i]] || 'Variable',
            }));
            const alerts = [];
            if (rainChance >= 65) alerts.push(`High rain chance (${rainChance}%) expected today.`);
            if (temp >= 37) alerts.push(`Heat advisory: peak temperature near ${temp}°C.`);
            return res.json({
              isSample: false,
              source: 'Open-Meteo Live Weather API',
              updatedAt: new Date().toISOString(),
              location: `${place.name}${place.admin1 ? `, ${place.admin1}` : ''}`,
              current: {
                temperature: temp,
                humidity,
                windSpeed,
                condition: WMO_LABELS[w.current.weather_code] || 'Clear',
                rainChance,
              },
              alerts,
              farmingTips: buildFarmingAdvice(temp, humidity, rainChance, windSpeed),
              forecast,
            });
          }
        }
      }
    } catch {
      // Offline environment or DNS blocked
    }

    // Clearly labelled offline sample fallback (NEVER presented as live weather!)
    return res.json({
      isSample: true,
      source: 'OFFLINE SAMPLE DATA (Unable to reach live weather API from this server)',
      updatedAt: null,
      location: `${city} (Sample Reference)`,
      current: {
        temperature: 29,
        humidity: 64,
        windSpeed: 12,
        condition: 'Partly Cloudy (Sample)',
        rainChance: 25,
      },
      alerts: ['Sample Mode: Connect to internet or set OPENWEATHER_API_KEY for real live weather alerts.'],
      farmingTips: [
        'Demo advice: In warm moderate conditions, morning irrigation helps reduce leaf evaporation.',
        'Enable live weather access before planning spraying or harvest schedules.',
      ],
      forecast: [
        { date: 'Day 1', maxTemp: 31, minTemp: 22, rainChance: 20, condition: 'Partly Cloudy (Sample)' },
        { date: 'Day 2', maxTemp: 30, minTemp: 22, rainChance: 35, condition: 'Light Clouds (Sample)' },
        { date: 'Day 3', maxTemp: 29, minTemp: 21, rainChance: 55, condition: 'Possible Showers (Sample)' },
        { date: 'Day 4', maxTemp: 31, minTemp: 22, rainChance: 15, condition: 'Mostly Clear (Sample)' },
        { date: 'Day 5', maxTemp: 32, minTemp: 23, rainChance: 10, condition: 'Clear (Sample)' },
      ],
    });
  })
);

// Market Prices (Agmarknet data.gov.in hook + clearly labelled reference dataset)
router.get(
  '/market-prices',
  asyncHandler(async (req, res) => {
    const { crop = '', market = '' } = req.query;

    if (env.dataGovApiKey) {
      try {
        const params = new URLSearchParams({
          'api-key': env.dataGovApiKey,
          format: 'json',
          limit: '30',
        });
        if (crop) params.set('filters[commodity]', String(crop));
        if (market) params.set('filters[market]', String(market));
        const apiRes = await fetch(
          `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?${params.toString()}`
        );
        if (apiRes.ok) {
          const data = await apiRes.json();
          const records = (data.records || []).map((r, i) => ({
            id: `live-${i}`,
            crop: r.commodity,
            market: r.market,
            state: r.state,
            unit: 'quintal',
            minPrice: Number(r.min_price),
            modalPrice: Number(r.modal_price),
            maxPrice: Number(r.max_price),
            date: r.arrival_date,
            history: [Number(r.min_price), Number(r.modal_price), Number(r.max_price)],
            source: 'data.gov.in — Agmarknet Live API',
            isSample: false,
          }));
          if (records.length > 0) {
            return res.json({
              prices: records,
              isSample: false,
              source: 'data.gov.in — Official Agmarknet Mandi API',
              lastUpdated: new Date().toISOString(),
            });
          }
        }
      } catch (err) {
        console.warn('[Market Prices] Live API failed:', err.message);
      }
    }

    let items = await db.list('marketPrices');
    if (crop) {
      const q = String(crop).toLowerCase();
      items = items.filter((m) => m.crop?.toLowerCase().includes(q));
    }
    if (market) {
      const q = String(market).toLowerCase();
      items = items.filter((m) => m.market?.toLowerCase().includes(q) || m.state?.toLowerCase().includes(q));
    }
    res.json({
      prices: items,
      isSample: true,
      source: 'Sample Reference Dataset — NOT live mandi prices (set DATA_GOV_API_KEY in server/.env for live Agmarknet data)',
      lastUpdated: items[0]?.date || '2026-12-20',
    });
  })
);

// Crop Calendar & Planner
const cropPlanSchema = z.object({
  cropName: z.string().min(2).max(100),
  fieldName: z.string().max(100).optional().default('Main Field'),
  plantingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  harvestDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  wateringIntervalDays: z.coerce.number().int().min(1).max(30).default(3),
  fertilizerSchedule: z.string().max(300).optional().default(''),
});

router.get(
  '/crop-plans',
  requireAuth,
  asyncHandler(async (req, res) => {
    const plans = await db.list('cropPlans', { userId: req.user.id });
    res.json({ plans });
  })
);

router.post(
  '/crop-plans',
  requireAuth,
  validate(cropPlanSchema),
  asyncHandler(async (req, res) => {
    const plan = await db.insert('cropPlans', {
      ...req.body,
      userId: req.user.id,
      tasks: [
        { id: `t-${Date.now()}-1`, title: `Soil prep & sowing: ${req.body.cropName}`, dueDate: req.body.plantingDate, done: false },
        { id: `t-${Date.now()}-2`, title: `Check watering cycle (every ${req.body.wateringIntervalDays} days)`, dueDate: req.body.plantingDate, done: false },
        { id: `t-${Date.now()}-3`, title: `Expected harvest: ${req.body.cropName}`, dueDate: req.body.harvestDate, done: false },
      ],
    });
    res.status(201).json({ plan });
  })
);

router.post(
  '/crop-plans/:id/tasks',
  requireAuth,
  validate(z.object({ title: z.string().min(2).max(160), dueDate: z.string().min(4).max(20) })),
  asyncHandler(async (req, res) => {
    const plan = await db.findById('cropPlans', req.params.id);
    if (!plan || (plan.userId !== req.user.id && req.user.role !== 'admin')) {
      return res.status(404).json({ error: 'Crop plan not found.' });
    }
    const tasks = [...(plan.tasks || []), { id: `t-${Date.now()}`, title: req.body.title, dueDate: req.body.dueDate, done: false }];
    const updated = await db.update('cropPlans', plan.id, { tasks });
    res.json({ plan: updated });
  })
);

router.put(
  '/crop-plans/:id/tasks/:taskId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const plan = await db.findById('cropPlans', req.params.id);
    if (!plan || (plan.userId !== req.user.id && req.user.role !== 'admin')) {
      return res.status(404).json({ error: 'Crop plan not found.' });
    }
    const tasks = (plan.tasks || []).map((t) => (t.id === req.params.taskId ? { ...t, done: !t.done } : t));
    const updated = await db.update('cropPlans', plan.id, { tasks });
    res.json({ plan: updated });
  })
);

router.delete(
  '/crop-plans/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const plan = await db.findById('cropPlans', req.params.id);
    if (!plan || (plan.userId !== req.user.id && req.user.role !== 'admin')) {
      return res.status(404).json({ error: 'Crop plan not found.' });
    }
    await db.remove('cropPlans', plan.id);
    res.json({ deleted: true });
  })
);

// Soil Health Analyzer (User-entered values ONLY — never claims automated sensing!)
const soilSchema = z.object({
  soilType: z.enum(['Red Soil', 'Black Soil (Cotton)', 'Alluvial Soil', 'Sandy Loam', 'Clay Loam', 'Laterite Soil']),
  ph: z.coerce.number().min(3).max(10),
  nitrogen: z.coerce.number().min(0).max(1000),
  phosphorus: z.coerce.number().min(0).max(1000),
  potassium: z.coerce.number().min(0).max(1000),
  location: z.string().max(120).optional().default(''),
  waterAvailability: z.enum(['Low', 'Moderate', 'High']),
});

function analyzeSoil(input) {
  const { soilType, ph, nitrogen, phosphorus, potassium, waterAvailability } = input;
  const suitableCrops = [];
  if (soilType === 'Red Soil') suitableCrops.push('Groundnut', 'Millets (Ragi/Kambu)', 'Tomato', 'Pulses');
  else if (soilType === 'Black Soil (Cotton)') suitableCrops.push('Cotton', 'Turmeric', 'Onion', 'Chickpea', 'Maize');
  else if (soilType === 'Alluvial Soil') suitableCrops.push('Paddy (Rice)', 'Sugarcane', 'Banana', 'Black Gram');
  else if (soilType === 'Sandy Loam') suitableCrops.push('Carrot', 'Watermelon', 'Groundnut', 'Coriander');
  else if (soilType === 'Clay Loam') suitableCrops.push('Paddy', 'Wheat', 'Broccoli', 'Okra');
  else suitableCrops.push('Cashew', 'Tapioca', 'Pepper', 'Coconut');

  if (waterAvailability === 'Low') {
    suitableCrops.unshift('Drought-tolerant Millets', 'Cowpea', 'Moringa');
  }

  const improvements = [];
  if (ph < 6.0) improvements.push('Soil is acidic (pH < 6.0): consider agricultural lime or dolomite after lab verification.');
  else if (ph > 7.8) improvements.push('Soil is alkaline (pH > 7.8): incorporate gypsum, green manure, and organic compost.');
  else improvements.push('Soil pH is in a healthy neutral-to-mild range for most food crops.');

  const organicSuggestions = [
    'Apply well-decomposed farmyard manure (FYM) or vermicompost before land preparation.',
    'Grow green manure crops like Sunn Hemp (Sunnai) or Dhaincha to fix natural nitrogen.',
    'Use Panchagavya or Jeevamrutham as bio-stimulants to enhance beneficial soil microbes.',
  ];

  const fertilizerGuidance = [];
  if (nitrogen < 200) fertilizerGuidance.push('Nitrogen appears low (user-entered): boost with neem-coated urea split doses or legume intercropping / azolla.');
  if (phosphorus < 15) fertilizerGuidance.push('Phosphorus appears low: apply rock phosphate enriched compost or PSB bio-fertilizer.');
  if (potassium < 120) fertilizerGuidance.push('Potassium appears low: consider wood ash (in small acidic soil doses) or organic potash.');
  if (!fertilizerGuidance.length) fertilizerGuidance.push('Entered NPK values look balanced. Maintain with periodic compost and soil testing every season.');

  return {
    suitableCrops: [...new Set(suitableCrops)].slice(0, 6),
    improvements,
    organicSuggestions,
    fertilizerGuidance,
    note: 'Generated from your manually entered soil values — no automated sensor reading was performed. Confirm exact fertilizer rates using an official Soil Health Card lab report.',
  };
}

router.post(
  '/soil/analyze',
  requireAuth,
  validate(soilSchema),
  asyncHandler(async (req, res) => {
    const guidance = analyzeSoil(req.body);
    const report = await db.insert('soilReports', {
      userId: req.user.id,
      ...req.body,
      ...guidance,
    });
    res.status(201).json({ report });
  })
);

router.get(
  '/soil/history',
  requireAuth,
  asyncHandler(async (req, res) => {
    const reports = await db.list('soilReports', { userId: req.user.id });
    res.json({ reports });
  })
);

// Global Search across products, equipment, seeds, gardens
router.get(
  '/search',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) return res.json({ products: [], equipment: [], seeds: [], gardens: [] });
    const [products, equipment, seeds, gardens] = await Promise.all([
      db.list('products', { isActive: true }),
      db.list('equipment'),
      db.list('seedListings'),
      db.list('gardens'),
    ]);
    res.json({
      products: products.filter((p) => `${p.name} ${p.category} ${p.location}`.toLowerCase().includes(q)).slice(0, 6),
      equipment: equipment.filter((e) => `${e.name} ${e.category} ${e.location}`.toLowerCase().includes(q)).slice(0, 6),
      seeds: seeds.filter((s) => `${s.name} ${s.category} ${s.location}`.toLowerCase().includes(q)).slice(0, 6),
      gardens: gardens.filter((g) => `${g.name} ${g.type} ${g.location}`.toLowerCase().includes(q)).slice(0, 6),
    });
  })
);

export default router;
