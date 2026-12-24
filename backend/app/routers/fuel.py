from __future__ import annotations

import csv
import io
from decimal import Decimal, ROUND_HALF_UP
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import asc, desc, select
from sqlalchemy.orm import Session

from app.config import get_config
from app.database import get_db
from app.models import FuelExpense, VehicleInfo
from app.schemas import FuelCreate, FuelOut, FuelUpdate

router = APIRouter(prefix="/api", tags=["Fuel Tracker"])


def _quantize(value: Decimal, places: str = "0.01") -> Decimal:
    return value.quantize(Decimal(places), rounding=ROUND_HALF_UP)


def recalculate_vehicle_mileage(db: Session, vehicle_id: int) -> None:
    """
    Recompute row-to-row mileage matching the formula:
        mileage_kmpl[i] = (odometer[i] - odometer[i - 1]) / liters[i - 1]
    Ordered chronologically by (refill_date ASC, odometer_reading ASC, id ASC).
    """
    cfg = get_config()
    decimals = int(cfg.get("mileage", {}).get("decimal_places", 2))
    quant_str = "0." + ("0" * max(0, decimals - 1)) + "1" if decimals > 0 else "1"

    rows = list(
        db.scalars(
            select(FuelExpense)
            .where(FuelExpense.vehicle_id == vehicle_id)
            .order_by(
                asc(FuelExpense.refill_date),
                asc(FuelExpense.odometer_reading),
                asc(FuelExpense.id),
            )
        ).all()
    )

    for idx, row in enumerate(rows):
        if idx == 0:
            row.distance_travelled = None
            row.mileage_kmpl = None
            continue

        prev = rows[idx - 1]
        distance = Decimal(row.odometer_reading) - Decimal(prev.odometer_reading)
        prev_liters = Decimal(prev.liters)

        row.distance_travelled = _quantize(distance, "0.01") if distance >= 0 else None
        if prev_liters > 0 and distance >= 0:
            row.mileage_kmpl = _quantize(distance / prev_liters, quant_str)
        else:
            row.mileage_kmpl = None

    db.flush()


def _resolve_fuel_pricing(
    liters: Decimal,
    price_per_liter: Optional[Decimal],
    total_cost: Optional[Decimal],
) -> tuple[Decimal, Decimal]:
    if total_cost is not None and price_per_liter is None:
        ppl = _quantize(total_cost / liters, "0.01") if liters > 0 else Decimal("0.00")
        return ppl, _quantize(total_cost, "0.01")
    if price_per_liter is not None and total_cost is None:
        cost = _quantize(price_per_liter * liters, "0.01")
        return _quantize(price_per_liter, "0.01"), cost
    if price_per_liter is not None and total_cost is not None:
        return _quantize(price_per_liter, "0.01"), _quantize(total_cost, "0.01")
    return Decimal("0.00"), Decimal("0.00")


def _ensure_vehicle(db: Session, vehicle_id: int) -> VehicleInfo:
    vehicle = db.get(VehicleInfo, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    return vehicle


@router.get("/vehicles/{vehicle_id}/fuel", response_model=list[FuelOut])
def list_fuel_expenses(
    vehicle_id: int,
    order: str = Query(default="desc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
):
    _ensure_vehicle(db, vehicle_id)
    direction = asc if order == "asc" else desc
    rows = db.scalars(
        select(FuelExpense)
        .where(FuelExpense.vehicle_id == vehicle_id)
        .order_by(
            direction(FuelExpense.refill_date),
            direction(FuelExpense.odometer_reading),
            direction(FuelExpense.id),
        )
    ).all()
    return rows


@router.post(
    "/vehicles/{vehicle_id}/fuel",
    response_model=FuelOut,
    status_code=status.HTTP_201_CREATED,
)
def create_fuel_expense(
    vehicle_id: int,
    payload: FuelCreate,
    db: Session = Depends(get_db),
):
    _ensure_vehicle(db, vehicle_id)
    ppl, total = _resolve_fuel_pricing(
        payload.liters, payload.price_per_liter, payload.total_cost
    )

    entry = FuelExpense(
        vehicle_id=vehicle_id,
        refill_date=payload.refill_date,
        odometer_reading=payload.odometer_reading,
        liters=payload.liters,
        price_per_liter=ppl,
        total_cost=total,
        fuel_category=payload.fuel_category or "Normal",
        station_name=payload.station_name,
        density=payload.density,
    )
    db.add(entry)
    db.flush()
    recalculate_vehicle_mileage(db, vehicle_id)
    db.commit()
    db.refresh(entry)
    return entry


@router.put("/fuel/{entry_id}", response_model=FuelOut)
def update_fuel_expense(
    entry_id: int,
    payload: FuelUpdate,
    db: Session = Depends(get_db),
):
    entry = db.get(FuelExpense, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Fuel record not found.")

    data = payload.model_dump(exclude_unset=True)
    for field in (
        "refill_date",
        "odometer_reading",
        "liters",
        "fuel_category",
        "station_name",
        "density",
    ):
        if field in data:
            setattr(entry, field, data[field])

    new_liters = Decimal(entry.liters)
    ppl_in = data.get("price_per_liter") if "price_per_liter" in data else None
    total_in = data.get("total_cost") if "total_cost" in data else None

    if "price_per_liter" in data or "total_cost" in data or "liters" in data:
        if total_in is not None or ppl_in is not None:
            ppl, total = _resolve_fuel_pricing(new_liters, ppl_in, total_in)
            entry.price_per_liter = ppl
            entry.total_cost = total
        else:
            ppl, total = _resolve_fuel_pricing(
                new_liters, Decimal(entry.price_per_liter), None
            )
            entry.price_per_liter = ppl
            entry.total_cost = total

    db.flush()
    recalculate_vehicle_mileage(db, entry.vehicle_id)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/vehicles/{vehicle_id}/fuel/export")
def export_fuel_expenses_csv(
    vehicle_id: int,
    db: Session = Depends(get_db),
):
    vehicle = _ensure_vehicle(db, vehicle_id)
    rows = db.scalars(
        select(FuelExpense)
        .where(FuelExpense.vehicle_id == vehicle_id)
        .order_by(
            asc(FuelExpense.refill_date),
            asc(FuelExpense.odometer_reading),
            asc(FuelExpense.id),
        )
    ).all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "Date",
            "Odometer (km)",
            "Liters",
            "Price per Liter",
            "Amount",
            "Petrol Bunk",
            "Category",
            "Density",
            "Distance Travelled (km)",
            "Mileage (km/L)",
        ]
    )
    for row in rows:
        writer.writerow(
            [
                row.refill_date.isoformat(),
                float(row.odometer_reading),
                float(row.liters),
                float(row.price_per_liter),
                float(row.total_cost),
                row.station_name or "",
                row.fuel_category,
                float(row.density) if row.density is not None else "",
                float(row.distance_travelled) if row.distance_travelled is not None else "",
                float(row.mileage_kmpl) if row.mileage_kmpl is not None else "",
            ]
        )

    safe_name = "".join(ch if ch.isalnum() or ch in ("-", "_") else "_" for ch in vehicle.name).strip("_") or "vehicle"
    filename = f"{safe_name}_fuel_expenses.csv"
    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.delete("/fuel/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_fuel_expense(entry_id: int, db: Session = Depends(get_db)):
    entry = db.get(FuelExpense, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Fuel record not found.")
    vehicle_id = entry.vehicle_id
    db.delete(entry)
    db.flush()
    recalculate_vehicle_mileage(db, vehicle_id)
    db.commit()
    return None
