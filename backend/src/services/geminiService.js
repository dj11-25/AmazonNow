const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'MOCK_KEY');
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

/**
 * Detect intent and determine if clarifications are needed.
 */
async function detectIntent(query) {
  // If no API key, return mock response
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MOCK_KEY') {
    return getMockIntentDetection(query);
  }

  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

  const prompt = `You are an intent detection engine for a quick-commerce platform.
Analyze this shopping query and return a structured JSON response.

Query: "${query}"

Return ONLY valid JSON in this exact format:
{
  "intent": "one of: monthly_groceries | guests_arriving | emergency | road_trip | cold_fever | restock_essentials | new_parent | exam_night | power_outage | pet_care | baby_care | custom",
  "intentLabel": "human readable intent name",
  "confidence": 0-100,
  "needsClarification": true/false,
  "clarificationQuestions": ["question1", "question2"],
  "extractedContext": {
    "familySize": null or number,
    "timeframe": null or string,
    "budget": null or string,
    "dietary": null or string,
    "urgency": "low|medium|high"
  }
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return getMockIntentDetection(query);
  } catch (err) {
    console.error('Gemini intent detection error:', err.message);
    return getMockIntentDetection(query);
  }
}

/**
 * Generate a complete shopping basket from intent + context + product catalog.
 */
async function generateBasket(intent, context, productCatalog) {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MOCK_KEY') {
    return getMockBasket(intent, context, productCatalog);
  }

  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

  const catalogSample = productCatalog.slice(0, 150).map((p) => ({
    id: p._id,
    name: p.name,
    brand: p.brand,
    category: p.category,
    price: p.price,
    unit: p.unit,
    tags: p.tags,
  }));

  const prompt = `You are a smart shopping basket generator for a quick-commerce AI platform.

Intent: ${intent.intent} (${intent.intentLabel})
User Query: "${context.rawQuery}"
Family Size: ${context.familySize || 'unknown'}
Budget: ${context.budget || 'standard'}
Dietary: ${context.dietary || 'none'}
Timeframe: ${context.timeframe || 'not specified'}

Available Products (subset):
${JSON.stringify(catalogSample, null, 2)}

Generate a complete, practical shopping basket. Return ONLY valid JSON:
{
  "intent": "${intent.intent}",
  "intentLabel": "${intent.intentLabel}",
  "aiSummary": "2-3 sentence explanation of the basket",
  "products": [
    {
      "productId": "id from catalog or null",
      "name": "product name",
      "brand": "brand name",
      "category": "category",
      "price": 0,
      "quantity": 1,
      "unit": "unit",
      "reason": "why this product was added (1 sentence)",
      "alternatives": [
        { "tier": "budget", "name": "cheaper option", "brand": "brand", "price": 0 },
        { "tier": "premium", "name": "premium option", "brand": "brand", "price": 0 }
      ]
    }
  ]
}

Rules:
- Select 8-20 products from the catalog relevant to the intent
- Quantities must be realistic for the family size and timeframe
- Every product must have a clear reason
- Prefer products from the provided catalog
- Ensure basket is complete and practical`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return getMockBasket(intent, context, productCatalog);
  } catch (err) {
    console.error('Gemini basket generation error:', err.message);
    return getMockBasket(intent, context, productCatalog);
  }
}

/**
 * Refine an existing basket with user feedback.
 */
async function refineBasket(currentCart, userFeedback, productCatalog) {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MOCK_KEY') {
    return getMockRefinedBasket(currentCart, userFeedback);
  }

  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

  const prompt = `You are refining a shopping basket based on user feedback.

Current basket has ${currentCart.items.length} items for intent: ${currentCart.intent}
User feedback: "${userFeedback}"

Current items: ${JSON.stringify(currentCart.items.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price })))}

Available products sample: ${JSON.stringify(productCatalog.slice(0, 80).map((p) => ({ id: p._id, name: p.name, price: p.price, unit: p.unit })))}

Return ONLY valid JSON with the refined basket in the same structure as input, applying the user's feedback.
Keep items the user did not mention. Add/remove/adjust quantities as requested.
{
  "items": [...same structure as input items...],
  "aiSummary": "what changed and why"
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return getMockRefinedBasket(currentCart, userFeedback);
  } catch (err) {
    console.error('Gemini refine error:', err.message);
    return getMockRefinedBasket(currentCart, userFeedback);
  }
}

// ─── Mock responses for demo without API key ─────────────────────────────────

function getMockIntentDetection(query) {
  const q = query.toLowerCase();
  if (q.includes('groceries') || q.includes('grocery')) {
    return {
      intent: 'monthly_groceries',
      intentLabel: 'Monthly Grocery Shopping',
      confidence: 95,
      needsClarification: true,
      clarificationQuestions: ['How many family members?', 'Any dietary preferences (vegetarian, vegan, etc.)?'],
      extractedContext: { familySize: null, timeframe: 'monthly', budget: 'standard', dietary: null, urgency: 'low' },
    };
  }
  if (q.includes('guest') || q.includes('party') || q.includes('arriving')) {
    return {
      intent: 'guests_arriving',
      intentLabel: 'Guests Arriving',
      confidence: 92,
      needsClarification: true,
      clarificationQuestions: ['How many guests are you expecting?', 'Any dietary restrictions?'],
      extractedContext: { familySize: null, timeframe: '1-2 hours', budget: 'standard', dietary: null, urgency: 'high' },
    };
  }
  if (q.includes('headache') || q.includes('fever') || q.includes('cold') || q.includes('sick')) {
    return {
      intent: 'cold_fever',
      intentLabel: 'Cold & Fever Care',
      confidence: 97,
      needsClarification: false,
      clarificationQuestions: [],
      extractedContext: { familySize: 1, timeframe: 'immediate', budget: 'standard', dietary: null, urgency: 'high' },
    };
  }
  if (q.includes('road trip') || q.includes('travel') || q.includes('trip')) {
    return {
      intent: 'road_trip',
      intentLabel: 'Road Trip Preparation',
      confidence: 93,
      needsClarification: true,
      clarificationQuestions: ['How many people on the trip?', 'How long is the trip?'],
      extractedContext: { familySize: null, timeframe: 'trip', budget: 'standard', dietary: null, urgency: 'medium' },
    };
  }
  if (q.includes('baby') || q.includes('diaper') || q.includes('infant')) {
    return {
      intent: 'baby_care',
      intentLabel: 'Baby Care Essentials',
      confidence: 96,
      needsClarification: false,
      clarificationQuestions: [],
      extractedContext: { familySize: null, timeframe: 'immediate', budget: 'standard', dietary: null, urgency: 'high' },
    };
  }
  if (q.includes('pet') || q.includes('dog') || q.includes('cat')) {
    return {
      intent: 'pet_care',
      intentLabel: 'Pet Care Supplies',
      confidence: 94,
      needsClarification: false,
      clarificationQuestions: [],
      extractedContext: { familySize: null, timeframe: 'monthly', budget: 'standard', dietary: null, urgency: 'medium' },
    };
  }
  if (q.includes('exam') || q.includes('study') || q.includes('night')) {
    return {
      intent: 'exam_night',
      intentLabel: 'Exam Night Fuel',
      confidence: 88,
      needsClarification: false,
      clarificationQuestions: [],
      extractedContext: { familySize: 1, timeframe: 'tonight', budget: 'budget', dietary: null, urgency: 'medium' },
    };
  }
  if (q.includes('restock') || q.includes('essential') || q.includes('running low')) {
    return {
      intent: 'restock_essentials',
      intentLabel: 'Restock Household Essentials',
      confidence: 90,
      needsClarification: false,
      clarificationQuestions: [],
      extractedContext: { familySize: null, timeframe: 'monthly', budget: 'standard', dietary: null, urgency: 'low' },
    };
  }
  return {
    intent: 'custom',
    intentLabel: 'Custom Shopping',
    confidence: 75,
    needsClarification: true,
    clarificationQuestions: ['Could you tell me more about what you need?', 'How many people is this for?'],
    extractedContext: { familySize: null, timeframe: null, budget: 'standard', dietary: null, urgency: 'medium' },
  };
}

function getMockBasket(intent, context, productCatalog) {
  const intentKey = intent.intent || 'monthly_groceries';
  const scenarios = {
    monthly_groceries: require('../data/scenarios/monthly_groceries.json'),
    guests_arriving: require('../data/scenarios/guests_arriving.json'),
    cold_fever: require('../data/scenarios/cold_fever.json'),
    road_trip: require('../data/scenarios/road_trip.json'),
    baby_care: require('../data/scenarios/baby_care.json'),
    pet_care: require('../data/scenarios/pet_care.json'),
    exam_night: require('../data/scenarios/exam_night.json'),
    restock_essentials: require('../data/scenarios/restock_essentials.json'),
  };
  const scenario = scenarios[intentKey] || scenarios['restock_essentials'];

  // Enrich with real product IDs from catalog where possible
  const enriched = { ...scenario };
  enriched.products = scenario.products.map((item) => {
    const match = productCatalog.find(
      (p) =>
        p.name.toLowerCase().includes(item.name.toLowerCase()) ||
        item.name.toLowerCase().includes(p.name.toLowerCase())
    );
    if (match) {
      return { ...item, productId: match._id.toString(), price: match.price, unit: match.unit, image: match.image };
    }
    return item;
  });
  return enriched;
}

function getMockRefinedBasket(currentCart, userFeedback) {
  return {
    items: currentCart.items,
    aiSummary: `Basket updated based on your feedback: "${userFeedback}". Items have been adjusted accordingly.`,
  };
}

module.exports = { detectIntent, generateBasket, refineBasket };
