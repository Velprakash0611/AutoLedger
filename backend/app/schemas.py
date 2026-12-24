from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Vehicles
# ---------------------------------------------------------------------------
class VehicleBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    owner_name: Optional[str] = Field(None, max_length=100)
    vehicle_type: str = Field(..., min_length=1, max_length=30)
    year: Optional[int] = Field(None, ge=1950, le=2100)
    date_of_purchase: Optional[date] = None
    registration_number: Optional[str] = Field(None, max_length=30)
    fuel_type: str = Field(default="Petrol", max_length=20)
    initial_odometer: Decimal = Field(default=Decimal("0.00"), ge=0)

    @field_validator("registration_number", "owner_name", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    owner_name: Optional[str] = Field(None, max_length=100)
    vehicle_type: Optional[str] = Field(None, min_length=1, max_length=30)
    year: Optional[int] = Field(None, ge=1950, le=2100)
    date_of_purchase: Optional[date] = None
    registration_number: Optional[str] = Field(None, max_length=30)
    fuel_type: Optional[str] = Field(None, max_length=20)
    initial_odometer: Optional[Decimal] = Field(None, ge=0)

    @field_validator("registration_number", "owner_name", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value


class VehicleOut(ORMBase):
    id: int
    name: str
    owner_name: Optional[str] = None
    vehicle_type: str
    year: Optional[int] = None
    date_of_purchase: Optional[date] = None
    registration_number: Optional[str] = None
    fuel_type: str
    initial_odometer: float
    created_at: datetime


class VehicleListItem(VehicleOut):
    latest_odometer: float = 0.0
    total_expenses: float = 0.0
    average_mileage: Optional[float] = None
    fuel_count: int = 0
    service_count: int = 0
    pending_challans: int = 0


# ---------------------------------------------------------------------------
# Fuel Tracker
# ---------------------------------------------------------------------------
class FuelCreate(BaseModel):
    refill_date: date
    odometer_reading: Decimal = Field(..., ge=0)
    liters: Decimal = Field(..., gt=0)
    price_per_liter: Optional[Decimal] = Field(None, ge=0)
    total_cost: Optional[Decimal] = Field(None, ge=0)
    fuel_category: str = Field(default="Normal", max_length=40)
    station_name: Optional[str] = Field(None, max_length=120)
    density: Optional[Decimal] = Field(None, gt=0, le=2000)

    @field_validator("station_name", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value


class FuelUpdate(BaseModel):
    refill_date: Optional[date] = None
    odometer_reading: Optional[Decimal] = Field(None, ge=0)
    liters: Optional[Decimal] = Field(None, gt=0)
    price_per_liter: Optional[Decimal] = Field(None, ge=0)
    total_cost: Optional[Decimal] = Field(None, ge=0)
    fuel_category: Optional[str] = Field(None, max_length=40)
    station_name: Optional[str] = Field(None, max_length=120)
    density: Optional[Decimal] = Field(None, gt=0, le=2000)

    @field_validator("station_name", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value


class FuelOut(ORMBase):
    id: int
    vehicle_id: int
    refill_date: date
    odometer_reading: float
    liters: float
    price_per_liter: float
    total_cost: float
    fuel_category: str
    station_name: Optional[str] = None
    density: Optional[float] = None
    mileage_kmpl: Optional[float] = None
    distance_travelled: Optional[float] = None


# ---------------------------------------------------------------------------
# Service Tracker & Items
# ---------------------------------------------------------------------------
class ServiceItemIn(BaseModel):
    item_name: str = Field(..., min_length=1, max_length=120)
    part_brand: Optional[str] = Field(None, max_length=80)
    quantity: Decimal = Field(default=Decimal("1.00"), gt=0)
    unit_cost: Decimal = Field(..., ge=0)
    warranty_months: Optional[int] = Field(None, ge=0, le=240)

    @field_validator("part_brand", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value


class ServiceItemOut(ORMBase):
    id: int
    service_id: int
    item_name: str
    part_brand: Optional[str] = None
    quantity: float
    unit_cost: float
    warranty_months: Optional[int] = None


class ServiceCreate(BaseModel):
    service_category: str = Field(..., min_length=1, max_length=40)
    service_date: date
    odometer_reading: Decimal = Field(..., ge=0)
    total_cost: Optional[Decimal] = Field(None, ge=0)
    labor_cost: Decimal = Field(default=Decimal("0.00"), ge=0)
    provider_name: Optional[str] = Field(None, max_length=120)
    summary: str = Field(..., min_length=1, max_length=200)
    items: list[ServiceItemIn] = Field(default_factory=list)

    @field_validator("provider_name", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value


class ServiceUpdate(BaseModel):
    service_category: Optional[str] = Field(None, min_length=1, max_length=40)
    service_date: Optional[date] = None
    odometer_reading: Optional[Decimal] = Field(None, ge=0)
    total_cost: Optional[Decimal] = Field(None, ge=0)
    labor_cost: Optional[Decimal] = Field(None, ge=0)
    provider_name: Optional[str] = Field(None, max_length=120)
    summary: Optional[str] = Field(None, min_length=1, max_length=200)
    items: Optional[list[ServiceItemIn]] = None

    @field_validator("provider_name", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value


class ServiceOut(ORMBase):
    id: int
    vehicle_id: int
    service_category: str
    service_date: date
    odometer_reading: float
    total_cost: float
    labor_cost: float
    provider_name: Optional[str] = None
    summary: str
    items: list[ServiceItemOut] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Traffic Challans
# ---------------------------------------------------------------------------
class ChallanCreate(BaseModel):
    challan_number: Optional[str] = Field(None, max_length=100)
    violation_datetime: datetime
    location: Optional[str] = Field(None, max_length=200)
    issuing_authority: Optional[str] = Field(None, max_length=120)
    fine_amount: Decimal = Field(..., ge=0)
    payment_status: str = Field(default="Pending", max_length=20)
    payment_date: Optional[date] = None

    @field_validator("challan_number", "location", "issuing_authority", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value


class ChallanUpdate(BaseModel):
    challan_number: Optional[str] = Field(None, max_length=100)
    violation_datetime: Optional[datetime] = None
    location: Optional[str] = Field(None, max_length=200)
    issuing_authority: Optional[str] = Field(None, max_length=120)
    fine_amount: Optional[Decimal] = Field(None, ge=0)
    payment_status: Optional[str] = Field(None, max_length=20)
    payment_date: Optional[date] = None

    @field_validator("challan_number", "location", "issuing_authority", mode="before")
    @classmethod
    def empty_to_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value


class ChallanOut(ORMBase):
    id: int
    vehicle_id: int
    challan_number: Optional[str] = None
    violation_datetime: datetime
    location: Optional[str] = None
    issuing_authority: Optional[str] = None
    fine_amount: float
    payment_status: str
    payment_date: Optional[date] = None
