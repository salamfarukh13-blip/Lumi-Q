# Lumi Q — AI Skincare Companion

Lumi Q is a working prototype for exploring skincare routines and experimental, image-derived facial appearance observations. It is not a medical or dermatological diagnostic tool.

## Current architecture

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend:** Python FastAPI
- **Image processing:** OpenCV + NumPy; the browser camera component uses MediaPipe for live face guidance
- **Database:** MongoDB Atlas, accessed only by FastAPI
- **No Supabase:** Supabase client code and direct dependencies have been removed from this version.

## Project structure

```text
Lumi-Q-main/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── scan.py
│   │   ├── database.py
│   │   └── main.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   ├── lib/
│   └── package.json
└── README.md
```

## 1. Configure MongoDB

1. Open `backend/.env.example`.
2. Copy it to `backend/.env`.
3. Replace the placeholder `MONGODB_URI` with your own MongoDB Atlas connection string.
4. Keep `MONGODB_DATABASE=lumiq`.
5. Do not upload `.env` to GitHub.

Example:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/?retryWrites=true&w=majority
MONGODB_DATABASE=lumiq
MONGODB_REQUIRED=false
LUMIQ_CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

For a deployed environment, set `MONGODB_REQUIRED=true` so the backend refuses to start without Atlas.

**Security:** Credentials that were present in the previously uploaded project should be rotated in MongoDB Atlas before reuse.

## 2. Start the backend (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API docs: `http://127.0.0.1:8000/docs`

Health check: `http://127.0.0.1:8000/health`

## 3. Configure and start the frontend

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Then:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

Keep both terminals running.

## API endpoints in this version

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | API information |
| GET | `/health` | Backend and MongoDB connection status |
| POST | `/api/v1/scan/analyze` | Image quality + experimental visual analysis |
| GET | `/api/v1/scan/products` | Read active products from MongoDB |
| POST | `/api/v1/chat/ask` | Prototype skincare guidance |

## Important implementation notes

- The browser's MediaPipe component guides face positioning; FastAPI performs server-side image checks and visual proxy calculations.
- Image-derived values are experimental visual estimates. They are affected by lighting, camera quality, makeup and angle. They are not clinically validated measurements.
- The new scan API accepts a face box supplied by the frontend or attempts OpenCV face detection for an uploaded image.
- Product reads use the MongoDB `products` collection. Expected product fields include `product_name`, `brand_name`, `category`, `description`, `price` or `price_inr`, `discount_price`, `image_url`, `product_url`, `ingredients` or `key_ingredients`, and `is_active`.
- If Atlas is not configured locally, the backend can still start with database-backed features unavailable. The dashboard may continue to show its local sample products.
- Scan history, routine completion and saved-product state are still stored in browser localStorage in this prototype. User accounts and cross-device persistence are not implemented yet.
- Authentication, protected admin APIs, durable scan/routine persistence, real AI-provider integration and verified payments remain future implementation tasks. Do not treat the prototype chat as a connected clinical AI system.

## Next implementation phases

1. MongoDB user authentication and profile APIs.
2. Persist scan history and routines by authenticated user.
3. Product catalog management and backend-protected admin access.
4. Context-aware AI chat provider integration with safety controls.
5. Orders and payment-gateway verification.
6. End-to-end testing and deployment.
