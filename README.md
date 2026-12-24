# AutoLedger — Vehicle Expense Tracker

Full-stack web application with separated `backend/` (Python FastAPI + SQLAlchemy 2.0 + Alembic + Neon PostgreSQL) and `frontend/` (React + Vite + Tailwind CSS + Framer Motion + Recharts) to track fuel refills, row-to-row mileage, maintenance services, spare parts, and traffic challans.

## Features
- **Multi-vehicle garage**: Add, edit, and delete vehicles with theme-matched studio renders for Bike, Scooter, and Car/SUV.
- **Four modules per vehicle**:
  - **Overview**: Bento dashboard with 3D tilt KPI cards, animated efficiency gauge, monthly expenses chart, expense split donut, fuel efficiency curve, and recent activity feed.
  - **Fuel Tracker**: Add/edit/delete refills, two-way `Amount <-> Price/L` calculation, optional fuel `density`, **CSV export**, odometer decrease warning, and automatic row-to-row mileage calculation.
  - **Service Tracker**: Track General Service, Tyre Service, Spare Parts Replacement, and Other with optional itemized parts (`service_items`) and warranty tracking.
  - **Traffic Challans**: Track violation date/time, challan number, location, authority, fine amount, and payment status (`Pending`, `Paid`, `Disputed`) with status and date filters. No Paid/Balance columns in the history table.
- **UI & responsiveness**:
  - 3D glassmorphic UI with the **Copper & Jade** color palette.
  - Dark and Light themes switched via a compact neon sliding icon toggle.
  - Collapsible desktop sidebar (expands to text / collapses to icons) and mobile top navigation bar (defaults to icons only).
  - Desktop tables and mobile stacked cards across Fuel Tracker and Traffic Challans.
  - Custom Copper & Jade `LoadingWave` (page loading) and `DotSpinner` (dashboard and table loading).
- **No authentication required**.
- **Version-friendly configuration**: Root `config.yaml` plus `.env` overrides for easy upgrades.

## Project Layout
```text
vehicle expense tracker/
├── config.yaml
├── .gitignore
├── README.md
├── backend/
│   ├── alembic/
│   │   ├── versions/
│   │   ├── env.py
│   │   └── script.py.mako
│   ├── alembic.ini
│   ├── app/
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── routers/
│   │       ├── vehicles.py
│   │       ├── fuel.py
│   │       ├── services.py
│   │       └── challans.py
│   ├── .env
│   ├── .env.example
│   ├── init_db.py
│   └── requirements.txt
└── frontend/
    ├── public/
    │   └── images/
    │       ├── hero-bike-dark.jpg
    │       ├── hero-bike-light.jpg
    │       ├── hero-scooter-dark.jpg
    │       ├── hero-scooter-light.jpg
    │       └── hero-car.jpg
    ├── src/
    │   ├── api/client.js
    │   ├── context/AppContext.jsx
    │   ├── components/
    │   │   ├── AddVehicleModal.jsx
    │   │   ├── ConfirmDialog.jsx
    │   │   ├── EfficiencyGauge.jsx
    │   │   ├── GlassTiltCard.jsx
    │   │   ├── Loaders.jsx
    │   │   ├── ThemeToggle.jsx
    │   │   ├── VehicleCard.jsx
    │   │   └── VehicleIllustration.jsx
    │   ├── pages/
    │   │   ├── LandingPage.jsx
    │   │   ├── VehicleLayout.jsx
    │   │   ├── OverviewTab.jsx
    │   │   ├── FuelTrackerTab.jsx
    │   │   ├── ServiceTrackerTab.jsx
    │   │   └── ChallanTab.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env
    ├── .env.example
    ├── package.json
    └── vite.config.js
```

## Database Schema (Neon PostgreSQL)
All table names and columns are defined in `backend/app/models.py`:

- **`vehicle_info`**: `id`, `name`, `owner_name`, `vehicle_type`, `year`, `date_of_purchase`, `registration_number`, `fuel_type`, `initial_odometer`, `created_at`
- **`fuel_expenses`**: `id`, `vehicle_id`, `refill_date`, `odometer_reading`, `liters`, `price_per_liter`, `total_cost`, `fuel_category`, `station_name`, `density`, `mileage_kmpl`, `distance_travelled`
- **`service_expense`**: `id`, `vehicle_id`, `service_category`, `service_date`, `odometer_reading`, `total_cost`, `labor_cost`, `provider_name`, `summary`
- **`service_items`**: `id`, `service_id`, `item_name`, `part_brand`, `quantity`, `unit_cost`, `warranty_months`
- **`traffic_challans`**: `id`, `vehicle_id`, `challan_number`, `violation_datetime`, `location`, `issuing_authority`, `fine_amount`, `payment_status`, `payment_date`

### Row-to-Row Fuel Mileage Formula
Fuel entries are ordered chronologically by `(refill_date ASC, odometer_reading ASC, id ASC)`:

```text
mileage_kmpl[i] = (odometer[i] - odometer[i - 1]) / liters[i - 1]
```

- First refill has no mileage (`—`).
- Average mileage on Overview and Fuel Tracker is the simple average of valid row-to-row `mileage_kmpl` values.
- Mileage is recalculated automatically after every fuel create, edit, import, or delete.

## Quick Start

### 1. Backend Setup (Windows PowerShell)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```
Set your Neon PostgreSQL connection string in `backend/.env`:
```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/vehicle_expenses?sslmode=require
```
Initialize tables (first time only):
```powershell
python init_db.py
```
Start the FastAPI server:
```powershell
uvicorn app.main:app --reload --port 8000
```
API docs (enabled when `APP_ENV` is not `production`): `http://localhost:8000/docs`.

### 2. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

Build for production:
```powershell
npm run build
```

## API Endpoints
- **System**: `GET /api/health`, `GET /api/config`
- **Vehicles**: `GET /api/vehicles`, `POST /api/vehicles`, `GET /api/vehicles/{id}`, `PUT /api/vehicles/{id}`, `DELETE /api/vehicles/{id}`, `GET /api/vehicles/{id}/summary`
- **Fuel Tracker**: `GET /api/vehicles/{id}/fuel`, `POST /api/vehicles/{id}/fuel`, `GET /api/vehicles/{id}/fuel/export`, `PUT /api/fuel/{entry_id}`, `DELETE /api/fuel/{entry_id}`
- **Service Tracker**: `GET /api/vehicles/{id}/services`, `POST /api/vehicles/{id}/services`, `PUT /api/services/{entry_id}`, `DELETE /api/services/{entry_id}`
- **Traffic Challans**: `GET /api/vehicles/{id}/challans`, `POST /api/vehicles/{id}/challans`, `GET /api/challans/{entry_id}`, `PUT /api/challans/{entry_id}`, `DELETE /api/challans/{entry_id}`

### CSV Export (Fuel Tracker)
Click **Export CSV** in the Fuel Tracker tab to download all fuel records for the selected vehicle in chronological order (`Date`, `Odometer (km)`, `Liters`, `Price per Liter`, `Amount`, `Petrol Bunk`, `Category`, `Density`, `Distance Travelled (km)`, `Mileage (km/L)`).

## Database Migrations (Alembic)
`init_db.py` creates missing tables only. When you later modify existing tables or columns in `backend/app/models.py`, use Alembic to migrate safely without losing data:

```powershell
cd backend
alembic revision --autogenerate -m "describe schema change"
alembic upgrade head
```

To roll back the latest migration:
```powershell
alembic downgrade -1
```

## Upgrading Versions & Production Checklist
- Update `app.version`, currency/unit defaults, or dropdown categories in root `config.yaml`.
- Override deployment-specific values (`DATABASE_URL`, `APP_ENV`, `APP_VERSION`, `CORS_ORIGINS`) in `backend/.env` and (`VITE_API_BASE_URL`) in `frontend/.env`.
- In production, set `APP_ENV=production` in `backend/.env` to disable `/docs`, `/redoc`, and `/openapi.json`, hide raw database errors in `/api/health`, and block wildcard `*` CORS origins.
- Set `CORS_ORIGINS` to your exact deployed frontend origin and `VITE_API_BASE_URL` to your deployed backend API URL before running `npm run build`.
- Keep `.env` files out of Git (already excluded in `.gitignore`).
