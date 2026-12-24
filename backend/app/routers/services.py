from __future__ import annotations

from decimal import Decimal, ROUND_HALF_UP
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import ServiceExpense, ServiceItem, VehicleInfo
from app.schemas import ServiceCreate, ServiceOut, ServiceUpdate

router = APIRouter(prefix="/api", tags=["Service Tracker"])


def _quantize(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _ensure_vehicle(db: Session, vehicle_id: int) -> VehicleInfo:
    vehicle = db.get(VehicleInfo, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    return vehicle


def _compute_total(labor_cost: Decimal, items_total: Decimal, provided: Optional[Decimal]) -> Decimal:
    if provided is not None:
        return _quantize(provided)
    return _quantize(labor_cost + items_total)


@router.get("/vehicles/{vehicle_id}/services", response_model=list[ServiceOut])
def list_services(
    vehicle_id: int,
    category: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    _ensure_vehicle(db, vehicle_id)
    stmt = (
        select(ServiceExpense)
        .options(selectinload(ServiceExpense.items))
        .where(ServiceExpense.vehicle_id == vehicle_id)
    )
    if category and category != "All":
        stmt = stmt.where(ServiceExpense.service_category == category)
    stmt = stmt.order_by(desc(ServiceExpense.service_date), desc(ServiceExpense.id))
    return db.scalars(stmt).all()


@router.post(
    "/vehicles/{vehicle_id}/services",
    response_model=ServiceOut,
    status_code=status.HTTP_201_CREATED,
)
def create_service(
    vehicle_id: int,
    payload: ServiceCreate,
    db: Session = Depends(get_db),
):
    _ensure_vehicle(db, vehicle_id)
    items_total = sum(
        (Decimal(item.quantity) * Decimal(item.unit_cost) for item in payload.items),
        Decimal("0.00"),
    )
    total_cost = _compute_total(Decimal(payload.labor_cost), items_total, payload.total_cost)

    service = ServiceExpense(
        vehicle_id=vehicle_id,
        service_category=payload.service_category,
        service_date=payload.service_date,
        odometer_reading=payload.odometer_reading,
        total_cost=total_cost,
        labor_cost=_quantize(Decimal(payload.labor_cost)),
        provider_name=payload.provider_name,
        summary=payload.summary,
    )
    for item in payload.items:
        service.items.append(
            ServiceItem(
                item_name=item.item_name,
                part_brand=item.part_brand,
                quantity=item.quantity,
                unit_cost=item.unit_cost,
                warranty_months=item.warranty_months,
            )
        )

    db.add(service)
    db.commit()
    refreshed = db.scalar(
        select(ServiceExpense)
        .options(selectinload(ServiceExpense.items))
        .where(ServiceExpense.id == service.id)
    )
    return refreshed


@router.put("/services/{entry_id}", response_model=ServiceOut)
def update_service(
    entry_id: int,
    payload: ServiceUpdate,
    db: Session = Depends(get_db),
):
    service = db.scalar(
        select(ServiceExpense)
        .options(selectinload(ServiceExpense.items))
        .where(ServiceExpense.id == entry_id)
    )
    if not service:
        raise HTTPException(status_code=404, detail="Service record not found.")

    data = payload.model_dump(exclude_unset=True)
    for field in (
        "service_category",
        "service_date",
        "odometer_reading",
        "labor_cost",
        "provider_name",
        "summary",
    ):
        if field in data:
            setattr(service, field, data[field])

    if "items" in data and payload.items is not None:
        service.items.clear()
        for item in payload.items:
            service.items.append(
                ServiceItem(
                    item_name=item.item_name,
                    part_brand=item.part_brand,
                    quantity=item.quantity,
                    unit_cost=item.unit_cost,
                    warranty_months=item.warranty_months,
                )
            )

    if "total_cost" in data and data["total_cost"] is not None:
        service.total_cost = _quantize(Decimal(data["total_cost"]))
    elif "items" in data or "labor_cost" in data:
        items_total = sum(
            (Decimal(i.quantity) * Decimal(i.unit_cost) for i in service.items),
            Decimal("0.00"),
        )
        service.total_cost = _quantize(Decimal(service.labor_cost) + items_total)

    db.commit()
    db.refresh(service)
    return service


@router.delete("/services/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_service(entry_id: int, db: Session = Depends(get_db)):
    service = db.get(ServiceExpense, entry_id)
    if not service:
        raise HTTPException(status_code=404, detail="Service record not found.")
    db.delete(service)
    db.commit()
    return None
