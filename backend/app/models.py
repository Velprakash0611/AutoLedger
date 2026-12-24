from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class VehicleInfo(Base):
    __tablename__ = "vehicle_info"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    owner_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    vehicle_type: Mapped[str] = mapped_column(String(30), nullable=False)
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    date_of_purchase: Mapped[date | None] = mapped_column(Date, nullable=True)
    registration_number: Mapped[str | None] = mapped_column(String(30), unique=True, nullable=True)
    fuel_type: Mapped[str] = mapped_column(String(20), nullable=False, default="Petrol")
    initial_odometer: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0.00"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    fuel_expenses: Mapped[list["FuelExpense"]] = relationship(
        back_populates="vehicle", cascade="all, delete-orphan"
    )
    service_expenses: Mapped[list["ServiceExpense"]] = relationship(
        back_populates="vehicle", cascade="all, delete-orphan"
    )
    traffic_challans: Mapped[list["TrafficChallan"]] = relationship(
        back_populates="vehicle", cascade="all, delete-orphan"
    )


class FuelExpense(Base):
    __tablename__ = "fuel_expenses"
    __table_args__ = (
        Index("ix_fuel_vehicle_date_odo", "vehicle_id", "refill_date", "odometer_reading"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    vehicle_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("vehicle_info.id", ondelete="CASCADE"), nullable=False
    )
    refill_date: Mapped[date] = mapped_column(Date, nullable=False)
    odometer_reading: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    liters: Mapped[Decimal] = mapped_column(Numeric(8, 3), nullable=False)
    price_per_liter: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    total_cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    fuel_category: Mapped[str] = mapped_column(String(40), nullable=False, default="Normal")
    station_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    density: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    mileage_kmpl: Mapped[Decimal | None] = mapped_column(Numeric(8, 2), nullable=True)
    distance_travelled: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)

    vehicle: Mapped["VehicleInfo"] = relationship(back_populates="fuel_expenses")


class ServiceExpense(Base):
    __tablename__ = "service_expense"
    __table_args__ = (
        Index("ix_service_vehicle_date", "vehicle_id", "service_date"),
        Index("ix_service_vehicle_category", "vehicle_id", "service_category"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    vehicle_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("vehicle_info.id", ondelete="CASCADE"), nullable=False
    )
    service_category: Mapped[str] = mapped_column(String(40), nullable=False)
    service_date: Mapped[date] = mapped_column(Date, nullable=False)
    odometer_reading: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    total_cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    labor_cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0.00"))
    provider_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    summary: Mapped[str] = mapped_column(String(200), nullable=False)

    vehicle: Mapped["VehicleInfo"] = relationship(back_populates="service_expenses")
    items: Mapped[list["ServiceItem"]] = relationship(
        back_populates="service", cascade="all, delete-orphan"
    )


class ServiceItem(Base):
    __tablename__ = "service_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    service_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("service_expense.id", ondelete="CASCADE"), nullable=False
    )
    item_name: Mapped[str] = mapped_column(String(120), nullable=False)
    part_brand: Mapped[str | None] = mapped_column(String(80), nullable=True)
    quantity: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=Decimal("1.00"))
    unit_cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    warranty_months: Mapped[int | None] = mapped_column(Integer, nullable=True)

    service: Mapped["ServiceExpense"] = relationship(back_populates="items")


class TrafficChallan(Base):
    __tablename__ = "traffic_challans"
    __table_args__ = (
        Index("ix_challan_vehicle_datetime", "vehicle_id", "violation_datetime"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    vehicle_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("vehicle_info.id", ondelete="CASCADE"), nullable=False
    )
    challan_number: Mapped[str | None] = mapped_column(String(100), nullable=True)
    violation_datetime: Mapped[datetime] = mapped_column(DateTime(timezone=False), nullable=False)
    location: Mapped[str | None] = mapped_column(String(200), nullable=True)
    issuing_authority: Mapped[str | None] = mapped_column(String(120), nullable=True)
    fine_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    payment_status: Mapped[str] = mapped_column(String(20), nullable=False, default="Pending")
    payment_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    vehicle: Mapped["VehicleInfo"] = relationship(back_populates="traffic_challans")
