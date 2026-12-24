from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import asc, desc, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import FuelExpense, ServiceExpense, TrafficChallan, VehicleInfo
from app.schemas import VehicleCreate, VehicleListItem, VehicleOut, VehicleUpdate

router = APIRouter(prefix="/api/vehicles", tags=["Vehicles"])


def _to_float(val: Any) -> float:
    return round(float(val), 2) if val is not None else 0.0


def _compute_vehicle_stats(db: Session, vehicle: VehicleInfo) -> dict[str, Any]:
    fuel_rows = list(
        db.scalars(
            select(FuelExpense)
            .where(FuelExpense.vehicle_id == vehicle.id)
            .order_by(
                asc(FuelExpense.refill_date),
                asc(FuelExpense.odometer_reading),
                asc(FuelExpense.id),
            )
        ).all()
    )
    service_rows = list(
        db.scalars(
            select(ServiceExpense)
            .where(ServiceExpense.vehicle_id == vehicle.id)
            .order_by(desc(ServiceExpense.service_date), desc(ServiceExpense.id))
        ).all()
    )
    challan_rows = list(
        db.scalars(
            select(TrafficChallan)
            .where(TrafficChallan.vehicle_id == vehicle.id)
            .order_by(desc(TrafficChallan.violation_datetime), desc(TrafficChallan.id))
        ).all()
    )

    fuel_total = sum((Decimal(r.total_cost) for r in fuel_rows), Decimal("0.00"))
    service_total = sum((Decimal(r.total_cost) for r in service_rows), Decimal("0.00"))
    paid_challans = sum(
        (Decimal(c.fine_amount) for c in challan_rows if c.payment_status == "Paid"),
        Decimal("0.00"),
    )
    outstanding_fines = sum(
        (Decimal(c.fine_amount) for c in challan_rows if c.payment_status != "Paid"),
        Decimal("0.00"),
    )

    odo_candidates = [Decimal(vehicle.initial_odometer)]
    odo_candidates.extend(Decimal(r.odometer_reading) for r in fuel_rows)
    odo_candidates.extend(Decimal(r.odometer_reading) for r in service_rows)
    latest_odometer = max(odo_candidates) if odo_candidates else Decimal("0.00")

    valid_mileages = [float(r.mileage_kmpl) for r in fuel_rows if r.mileage_kmpl is not None]
    average_mileage = (
        round(sum(valid_mileages) / len(valid_mileages), 2) if valid_mileages else None
    )

    return {
        "fuel_rows": fuel_rows,
        "service_rows": service_rows,
        "challan_rows": challan_rows,
        "fuel_total": _to_float(fuel_total),
        "service_total": _to_float(service_total),
        "paid_challans": _to_float(paid_challans),
        "outstanding_fines": _to_float(outstanding_fines),
        "total_expenses": _to_float(fuel_total + service_total + paid_challans),
        "latest_odometer": _to_float(latest_odometer),
        "average_mileage": average_mileage,
        "pending_challan_count": sum(1 for c in challan_rows if c.payment_status == "Pending"),
    }


@router.get("", response_model=list[VehicleListItem])
def list_vehicles(db: Session = Depends(get_db)):
    vehicles = db.scalars(select(VehicleInfo).order_by(desc(VehicleInfo.created_at))).all()
    items: list[VehicleListItem] = []
    for v in vehicles:
        stats = _compute_vehicle_stats(db, v)
        items.append(
            VehicleListItem(
                id=v.id,
                name=v.name,
                owner_name=v.owner_name,
                vehicle_type=v.vehicle_type,
                year=v.year,
                date_of_purchase=v.date_of_purchase,
                registration_number=v.registration_number,
                fuel_type=v.fuel_type,
                initial_odometer=float(v.initial_odometer),
                created_at=v.created_at,
                latest_odometer=stats["latest_odometer"],
                total_expenses=stats["total_expenses"],
                average_mileage=stats["average_mileage"],
                fuel_count=len(stats["fuel_rows"]),
                service_count=len(stats["service_rows"]),
                pending_challans=stats["pending_challan_count"],
            )
        )
    return items


@router.post("", response_model=VehicleOut, status_code=status.HTTP_201_CREATED)
def create_vehicle(payload: VehicleCreate, db: Session = Depends(get_db)):
    vehicle = VehicleInfo(
        name=payload.name.strip(),
        owner_name=payload.owner_name,
        vehicle_type=payload.vehicle_type,
        year=payload.year,
        date_of_purchase=payload.date_of_purchase,
        registration_number=payload.registration_number,
        fuel_type=payload.fuel_type,
        initial_odometer=payload.initial_odometer,
    )
    db.add(vehicle)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A vehicle with this registration number already exists.",
        )
    db.refresh(vehicle)
    return vehicle


@router.get("/{vehicle_id}", response_model=VehicleOut)
def get_vehicle(vehicle_id: int, db: Session = Depends(get_db)):
    vehicle = db.get(VehicleInfo, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    return vehicle


@router.put("/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(vehicle_id: int, payload: VehicleUpdate, db: Session = Depends(get_db)):
    vehicle = db.get(VehicleInfo, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(vehicle, field, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A vehicle with this registration number already exists.",
        )
    db.refresh(vehicle)
    return vehicle


@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(vehicle_id: int, db: Session = Depends(get_db)):
    vehicle = db.get(VehicleInfo, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    db.delete(vehicle)
    db.commit()
    return None


@router.get("/{vehicle_id}/summary")
def get_vehicle_summary(vehicle_id: int, db: Session = Depends(get_db)):
    vehicle = db.get(VehicleInfo, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")

    stats = _compute_vehicle_stats(db, vehicle)
    fuel_rows: list[FuelExpense] = stats["fuel_rows"]
    service_rows: list[ServiceExpense] = stats["service_rows"]
    challan_rows: list[TrafficChallan] = stats["challan_rows"]

    total_liters = sum((Decimal(r.liters) for r in fuel_rows), Decimal("0.000"))
    avg_price_per_liter = (
        round(stats["fuel_total"] / float(total_liters), 2) if total_liters > 0 else 0.0
    )

    first_odo = (
        float(fuel_rows[0].odometer_reading)
        if fuel_rows
        else float(vehicle.initial_odometer)
    )
    distance_span = max(0.0, stats["latest_odometer"] - first_odo)
    operating_expense = stats["fuel_total"] + stats["service_total"]
    cost_per_km = round(operating_expense / distance_span, 2) if distance_span > 0 else None

    # Monthly stacked chart data
    monthly: dict[str, dict[str, float]] = defaultdict(
        lambda: {"fuel": 0.0, "service": 0.0, "challans": 0.0}
    )
    for r in fuel_rows:
        key = r.refill_date.strftime("%Y-%m")
        monthly[key]["fuel"] += float(r.total_cost)
    for s in service_rows:
        key = s.service_date.strftime("%Y-%m")
        monthly[key]["service"] += float(s.total_cost)
    for c in challan_rows:
        if c.payment_status == "Paid":
            key = (c.payment_date or c.violation_datetime.date()).strftime("%Y-%m")
            monthly[key]["challans"] += float(c.fine_amount)

    monthly_expenses = []
    for month_key in sorted(monthly.keys()):
        label = datetime.strptime(month_key, "%Y-%m").strftime("%b %Y")
        monthly_expenses.append(
            {
                "month_key": month_key,
                "month": label,
                "fuel": round(monthly[month_key]["fuel"], 2),
                "service": round(monthly[month_key]["service"], 2),
                "challans": round(monthly[month_key]["challans"], 2),
            }
        )

    # Mileage trend (row-to-row valid points)
    mileage_trend = [
        {
            "date": r.refill_date.strftime("%d %b"),
            "full_date": r.refill_date.isoformat(),
            "odometer": float(r.odometer_reading),
            "mileage": float(r.mileage_kmpl),
        }
        for r in fuel_rows
        if r.mileage_kmpl is not None
    ]

    # Service breakdown by category
    service_by_cat: dict[str, float] = defaultdict(float)
    for s in service_rows:
        service_by_cat[s.service_category] += float(s.total_cost)

    expense_breakdown = [
        {"name": "Fuel", "value": stats["fuel_total"]},
        {"name": "Service", "value": stats["service_total"]},
        {"name": "Paid Challans", "value": stats["paid_challans"]},
    ]
    expense_breakdown = [item for item in expense_breakdown if item["value"] > 0]

    challan_status_counts = {"Paid": 0, "Pending": 0, "Disputed": 0}
    for c in challan_rows:
        challan_status_counts[c.payment_status] = (
            challan_status_counts.get(c.payment_status, 0) + 1
        )
    challan_summary = [
        {"name": k, "value": v} for k, v in challan_status_counts.items() if v > 0
    ]

    # Recent activity across all three modules
    activities = []
    for r in fuel_rows[-8:]:
        activities.append(
            {
                "id": f"fuel-{r.id}",
                "type": "fuel",
                "title": r.station_name or f"{r.fuel_category} Fuel Refill",
                "subtitle": f"{float(r.liters):.2f} L at {float(r.odometer_reading):,.0f} km",
                "date": r.refill_date.isoformat(),
                "amount": float(r.total_cost),
                "badge": f"{float(r.mileage_kmpl):.2f} km/L" if r.mileage_kmpl else r.fuel_category,
            }
        )
    for s in service_rows[:8]:
        activities.append(
            {
                "id": f"service-{s.id}",
                "type": "service",
                "title": s.summary,
                "subtitle": s.provider_name or s.service_category,
                "date": s.service_date.isoformat(),
                "amount": float(s.total_cost),
                "badge": s.service_category,
            }
        )
    for c in challan_rows[:8]:
        activities.append(
            {
                "id": f"challan-{c.id}",
                "type": "challan",
                "title": c.location or c.challan_number or "Traffic Challan",
                "subtitle": c.issuing_authority or c.payment_status,
                "date": c.violation_datetime.date().isoformat(),
                "amount": float(c.fine_amount),
                "badge": c.payment_status,
            }
        )
    activities.sort(key=lambda item: item["date"], reverse=True)

    return {
        "vehicle": VehicleOut.model_validate(vehicle).model_dump(),
        "kpis": {
            "total_expenses": stats["total_expenses"],
            "fuel_expenses": stats["fuel_total"],
            "service_expenses": stats["service_total"],
            "traffic_fines_paid": stats["paid_challans"],
            "outstanding_fines": stats["outstanding_fines"],
            "average_mileage": stats["average_mileage"],
            "latest_odometer": stats["latest_odometer"],
            "cost_per_km": cost_per_km,
            "total_liters": round(float(total_liters), 2),
            "avg_price_per_liter": avg_price_per_liter,
            "distance_span": round(distance_span, 2),
            "fuel_count": len(fuel_rows),
            "service_count": len(service_rows),
            "challan_count": len(challan_rows),
        },
        "monthly_expenses": monthly_expenses,
        "mileage_trend": mileage_trend,
        "expense_breakdown": expense_breakdown,
        "service_breakdown": [
            {"name": k, "value": round(v, 2)} for k, v in service_by_cat.items()
        ],
        "challan_summary": challan_summary,
        "recent_activity": activities[:6],
    }
