# IntentCart — AI-Powered Intent Commerce Platform

> **Amazon HackOn 2026** · Theme: Reimagining Urgent Shopping  
> **Tagline: Shop outcomes, not products.**

---

## What is IntentCart?

IntentCart replaces traditional e-commerce search with **AI intent understanding**. Instead of browsing products, users describe their **need, goal, or situation** — and the AI generates a complete, reasoned shopping basket in seconds.

```
User: "Guests are arriving in 1 hour"
  ↓
AI: Detects intent → guests_arriving
AI: Generates basket → chips, cola, ice cream, disposable plates, tissues...
AI: Explains each item → "Haldiram's Bhujia — crowd-pleasing Indian snack"
User: One-tap checkout
```

---

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Gemini API key (optional — app works with mock data without it)

### 1. Clone & Install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Environment Setup

**Backend** — copy `.env.example` to `.env`:
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/intent-commerce
JWT_SECRET=your_super_secret_jwt_key
GEMINI_API_KEY=your_gemini_api_key   # Optional — mock mode works without it
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

**Frontend** — already set up with defaults:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### 3. Seed the Database

```bash
cd backend
npm run seed
```

This creates:
- 80+ real products across all categories
- 6 demo users with purchase history
- Replenishment predictions ready to display

Demo credentials:
- **Email:** `demo@intentcommerce.ai`
- **Password:** `demo1234`

### 4. Run the App

```bash
# Terminal 1 — Backend
cd backend
npm run dev    # starts on http://localhost:8000

# Terminal 2 — Frontend
cd frontend
npm run dev    # starts on http://localhost:5173
```

Open [http://localhost:5173](http://localhost:5173)

---

## Demo Scenarios

All 7 scenarios work immediately with mock data (no Gemini key needed):

| Prompt | Intent | Items Generated |
|--------|--------|-----------------|
| "Need groceries for a month for family of 4" | Monthly Groceries | Rice, Dal, Oil, Spices, Milk... |
| "Guests are arriving in 1 hour" | Guests Arriving | Chips, Cola, Ice Cream, Plates... |
| "I have a headache and fever" | Cold & Fever | Thermometer, ORS, Vicks, Honey... |
| "Planning a road trip for 2 days" | Road Trip | Water, Energy Bars, Wipes, Charger... |
| "Baby needs care supplies" | Baby Care | Diapers, Wipes, Lotion, Formula... |
| "My dog needs monthly supplies" | Pet Care | Dog Food, Treats, Shampoo... |
| "Exam night fuel" | Exam Night | Coffee, Energy Drinks, Nuts, Highlighters... |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Frontend (Next.js 15)              │
│  HomePage → IntentSearch → ClarificationFlow →       │
│  BasketPage → CartItems → Checkout → OrderSuccess     │
│                                                       │
│  ReplenishmentSection → ReplenishmentCards            │
└───────────────────┬─────────────────────────────────┘
                    │ REST API
┌───────────────────▼─────────────────────────────────┐
│                    Backend (Express.js)               │
│                                                       │
│  /api/generate-cart  ──→  GeminiService              │
│  /api/refine-cart    ──→  GeminiService              │
│  /api/replenishment  ──→  ReplenishmentEngine        │
│  /api/orders         ──→  OrderController            │
│  /api/history        ──→  HistoryController          │
│  /api/auth           ──→  JWT Auth                   │
└───────────────────┬─────────────────────────────────┘
                    │ Mongoose ODM
┌───────────────────▼─────────────────────────────────┐
│                    MongoDB Atlas                      │
│  Users · Products · Orders · PurchaseHistory ·       │
│  Predictions · GeneratedCarts                        │
└─────────────────────────────────────────────────────┘
```

### Replenishment Engine Algorithm

No ML required — pure statistical analysis:

1. Group user's purchase history by product
2. Calculate **average interval** between purchases (in days)
3. Compute **confidence score** based on:
   - Purchase count (more data = higher confidence)
   - Interval consistency (lower variance = higher confidence)
4. Predict **depletion date** = lastPurchaseDate + avgInterval
5. Classify status: `overdue` | `due_soon` | `upcoming`

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/generate-cart` | Generate AI basket from intent |
| POST | `/api/refine-cart` | Refine basket with feedback |
| GET | `/api/cart/:cartId` | Get a specific cart |
| GET | `/api/replenishment` | Get replenishment predictions |
| POST | `/api/replenishment/refresh` | Recompute predictions |
| POST | `/api/orders/checkout` | Place order from cart |
| GET | `/api/orders` | List user orders |
| GET | `/api/history` | Purchase history |
| GET | `/api/products` | Product catalog |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/demo-login` | Demo login (no password needed) |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, TypeScript, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas (Mongoose ODM) |
| AI | Google Gemini 1.5 Flash |
| Auth | JWT (jsonwebtoken) |
| Deployment | AWS Amplify (frontend) + EC2/ECS (backend) |

---

## Deployment

### AWS Amplify (Frontend)

1. Push frontend folder to GitHub
2. Connect to AWS Amplify
3. Build settings:
   ```
   Build command: npm run build
   Output directory: .next
   ```
4. Add environment variables:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend-url.com
   ```

### Backend on EC2 / ECS

```bash
# Install dependencies
npm install --production

# Set environment variables
export MONGODB_URI="your_atlas_uri"
export JWT_SECRET="your_secret"
export GEMINI_API_KEY="your_key"
export NODE_ENV=production
export PORT=5000
export FRONTEND_URL="https://your-amplify-url.amplifyapp.com"

# Start
npm start
```

Or use the provided Docker setup:

```bash
docker build -t intentcart-backend .
docker run -p 5000:5000 --env-file .env intentcart-backend
```

---

## Project Structure

```
amazon now/
├── frontend/               # Next.js 15 app
│   ├── app/
│   │   ├── page.tsx        # Home — Intent search + Replenishment
│   │   ├── basket/         # AI Basket review + checkout
│   │   ├── orders/         # Order history
│   │   └── history/        # Purchase history + analytics
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── CartItemCard.tsx
│   │   ├── ReplenishmentCard.tsx
│   │   ├── AITypingIndicator.tsx
│   │   └── ui/             # Badge, Skeleton
│   ├── hooks/
│   │   └── useAuth.ts
│   └── lib/
│       ├── api.ts           # Axios API client
│       └── utils.ts         # Helpers, constants
│
├── backend/                # Express.js API
│   └── src/
│       ├── index.js         # App entry point
│       ├── models/          # MongoDB schemas
│       ├── routes/          # API routes
│       ├── services/
│       │   ├── geminiService.js       # AI integration
│       │   └── replenishmentEngine.js # Prediction logic
│       ├── middleware/
│       │   └── auth.js      # JWT middleware
│       ├── data/scenarios/  # Mock scenario JSONs
│       └── utils/
│           └── seed.js      # Database seed script
│
└── README.md
```

---

## Gemini Integration

The app uses **Gemini 1.5 Flash** for:

1. **Intent Detection** — classify query into known intent types
2. **Basket Generation** — generate complete product list with quantities and reasons
3. **Cart Refinement** — update basket based on user feedback

When `GEMINI_API_KEY` is not set, the app falls back to **pre-built mock scenarios** that work identically for demos.

---

## Features Delivered

- ✅ Intent-based shopping (8 intent types)
- ✅ AI clarification flow (follow-up questions)
- ✅ Complete basket with AI reasoning per item
- ✅ Product alternatives (budget / standard / premium)
- ✅ Cart refinement via natural language
- ✅ One-click checkout
- ✅ Smart replenishment engine (no ML)
- ✅ Purchase history & spend analytics
- ✅ JWT authentication with demo login
- ✅ Dark premium UI (Amazon-inspired)
- ✅ Mobile-first responsive design
- ✅ Loading skeletons & AI animations
- ✅ Full mock product catalog (80+ products)
- ✅ 7 pre-built demo scenarios
- ✅ MongoDB Atlas integration
- ✅ AWS Amplify deployment ready

---

*Built for Amazon HackOn 2026 · "Shop outcomes, not products."*
