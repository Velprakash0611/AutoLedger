from __future__ import annotations

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import TrafficChallan, VehicleInfo
from app.schemas import ChallanCreate, ChallanOut, ChallanUpdate

router = APIRouter(prefix="/api", tags=["Traffic Challans"])


def _ensure_vehicle(db: Session, vehicle_id: int) -> VehicleInfo:
    vehicle = db.get(VehicleInfo, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    return vehicle


@router.get("/vehicles/{vehicle_id}/challans", response_model=list[ChallanOut])
def list_challans(
    vehicle_id: int,
    payment_status: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
):
    _ensure_vehicle(db, vehicle_id)
    stmt = select(TrafficChallan).where(TrafficChallan.vehicle_id == vehicle_id)
    if payment_status and payment_status != "All":
        stmt = stmt.where(TrafficChallan.payment_status == payment_status)
    if start_date:
        stmt = stmt.where(TrafficChallan.violation_datetime >= start_date)
    if end_date:
        stmt = stmt.where(
            TrafficChallan.violation_datetime <= f"{end_date.isoformat()} 23:59:59"
        )
    stmt = stmt.order_by(desc(TrafficChallan.violation_datetime), desc(TrafficChallan.id))
    return db.scalars(stmt).all()


@router.post(
    "/vehicles/{vehicle_id}/challans",
    response_model=ChallanOut,
    status_code=status.HTTP_201_CREATED,
)
def create_challan(
    vehicle_id: int,
    payload: ChallanCreate,
    db: Session = Depends(get_db),
):
    _ensure_vehicle(db, vehicle_id)
    challan = TrafficChallan(
        vehicle_id=vehicle_id,
        challan_number=payload.challan_number,
        violation_datetime=payload.violation_datetime,
        location=payload.location,
        issuing_authority=payload.issuing_authority,
        fine_amount=payload.fine_amount,
        payment_status=payload.payment_status,
        payment_date=payload.payment_date,
    )
    db.add(challan)
    db.commit()
    db.refresh(challan)
    return challan


@router.get("/challans/{entry_id}", response_model=ChallanOut)
def get_challan(entry_id: int, db: Session = Depends(get_db)):
    challan = db.get(TrafficChallan, entry_id)
    if not challan:
        raise HTTPException(status_code=404, detail="Challan not found.")
    return challan


@router.put("/challans/{entry_id}", response_model=ChallanOut)
def update_challan(
    entry_id: int,
    payload: ChallanUpdate,
    db: Session = Depends(get_db),
):
    challan = db.get(TrafficChallan, entry_id)
    if not challan:
        raise HTTPException(status_code=404, detail="Challan not found.")

    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(challan, field, value)

    db.commit()
    db.refresh(challan)
    return challan


@router.delete("/challans/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_challan(entry_id: int, db: Session = Depends(get_db)):
    challan = db.get(TrafficChallan, entry_id)
    if not challan:
        raise HTTPException(status_code=404, detail="Challan not found.")
    db.delete(challan)
    db.commit()
    return None
