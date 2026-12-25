from datetime import datetime, date
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from .database import Base


# 1. store_settings
class StoreSetting(Base):
    __tablename__ = "store_settings"

    id = Column(Integer, primary_key=True, index=True)
    store_name = Column(String(160), nullable=False, default="My Homeopathic Pharmacy & Clinic")
    tagline = Column(String(200), nullable=False, default="Authentic Homeopathic Remedies & Clinical Care")
    address = Column(String(255), nullable=False, default="Main Boulevard, Medical Plaza")
    phone = Column(String(60), nullable=False, default="+92 300 0000000")
    email = Column(String(120), nullable=False, default="info@myhomeoclinic.com")
    license_no = Column(String(100), nullable=False, default="HMP-LIC-2026-001")
    currency_symbol = Column(String(16), nullable=False, default="Rs.")
    default_tax_rate = Column(Float, nullable=False, default=0.0)
    receipt_footer = Column(
        String(300),
        nullable=False,
        default="Thank you for visiting! Keep remedies away from strong odors & direct sunlight.",
    )
    low_stock_default = Column(Float, nullable=False, default=10.0)
    near_expiry_days = Column(Integer, nullable=False, default=60)
    slow_stock_days = Column(Integer, nullable=False, default=45)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


# 2. branches
class Branch(Base):
    __tablename__ = "branches"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(140), nullable=False, unique=True)
    address = Column(String(255), nullable=True, default="")
    phone = Column(String(60), nullable=True, default="")
    tax_number = Column(String(80), nullable=True, default="")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    users = relationship("User", back_populates="branch")
    stocks = relationship("BranchStock", back_populates="branch")


# 3. users
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), nullable=False, unique=True, index=True)
    full_name = Column(String(120), nullable=False)
    password_hash = Column(String(128), nullable=False)
    role = Column(String(24), nullable=False, default="cashier")  # admin / manager / cashier
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    branch = relationship("Branch", back_populates="users")


# 4. products
class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String(64), nullable=False, unique=True, index=True)
    barcode = Column(String(64), nullable=False, unique=True, index=True)
    name = Column(String(180), nullable=False, index=True)
    latin_or_botanical_name = Column(String(180), nullable=True, default="")
    alias_names = Column(String(255), nullable=True, default="")
    potency = Column(String(32), nullable=False, default="30C")
    category = Column(String(80), nullable=False, default="Dilutions & Potencies")
    item_type = Column(String(32), nullable=False, default="sealed_bottle")
    # sealed_bottle / liquid_dilution / loose_globules / dispensing_unit
    unit = Column(String(24), nullable=False, default="bottle")
    # bottle / ml / dram / g / tube / pack / piece
    pack_size = Column(String(64), nullable=True, default="30ml")
    rack_location = Column(String(48), nullable=True, default="")
    brand_or_manufacturer = Column(String(120), nullable=True, default="")
    batch_no = Column(String(64), nullable=True, default="")
    expiry_date = Column(Date, nullable=True)
    cost_price = Column(Float, nullable=False, default=0.0)
    sale_price = Column(Float, nullable=False, default=0.0)
    discount_pct = Column(Float, nullable=False, default=0.0)
    tax_rate = Column(Float, nullable=False, default=0.0)
    stock_qty = Column(Float, nullable=False, default=0.0)
    low_stock_alert = Column(Float, nullable=False, default=10.0)
    slow_stock_days_override = Column(Integer, nullable=True)
    last_sold_at = Column(DateTime, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    branch_stocks = relationship("BranchStock", back_populates="product", cascade="all, delete-orphan")


# 5. branch_stocks
class BranchStock(Base):
    __tablename__ = "branch_stocks"
    __table_args__ = (UniqueConstraint("branch_id", "product_id", name="uq_branch_product"),)

    id = Column(Integer, primary_key=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    stock_qty = Column(Float, nullable=False, default=0.0)

    branch = relationship("Branch", back_populates="stocks")
    product = relationship("Product", back_populates="branch_stocks")


# 6. stock_transfers
class StockTransfer(Base):
    __tablename__ = "stock_transfers"

    id = Column(Integer, primary_key=True, index=True)
    transfer_no = Column(String(48), nullable=False, unique=True, index=True)
    from_branch_id = Column(Integer, ForeignKey("branches.id"), nullable=False)
    to_branch_id = Column(Integer, ForeignKey("branches.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(180), nullable=False)
    qty = Column(Float, nullable=False)
    unit = Column(String(24), nullable=False, default="bottle")
    transferred_by = Column(String(100), nullable=False)
    note = Column(String(255), nullable=True, default="")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# 7. prescription_templates
class PrescriptionTemplate(Base):
    __tablename__ = "prescription_templates"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(48), nullable=False, unique=True, index=True)
    name = Column(String(180), nullable=False)
    category = Column(String(64), nullable=False, default="Acute_Remedy")
    # Acute_Remedy / Chronic_Kit / Mother_Tincture_Mix / Biochemic_Combo / Custom
    default_dispensing_fee = Column(Float, nullable=False, default=0.0)
    dosage_instructions = Column(Text, nullable=True, default="")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    items = relationship("PrescriptionItem", back_populates="template", cascade="all, delete-orphan")


# 8. prescription_items
class PrescriptionItem(Base):
    __tablename__ = "prescription_items"

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey("prescription_templates.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(180), nullable=False)
    potency = Column(String(32), nullable=False, default="")
    qty_in_product_unit = Column(Float, nullable=False, default=1.0)
    display_dose_label = Column(String(120), nullable=True, default="")

    template = relationship("PrescriptionTemplate", back_populates="items")


# 9. customers
class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(140), nullable=False, index=True)
    phone = Column(String(48), nullable=True, default="")
    address = Column(String(255), nullable=True, default="")
    customer_type = Column(String(32), nullable=False, default="Walk-in")
    # Walk-in / Regular_Patient / Clinic_Wholesale
    credit_limit = Column(Float, nullable=False, default=0.0)
    credit_balance = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# 10. suppliers
class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(140), nullable=False, index=True)
    company = Column(String(160), nullable=True, default="")
    phone = Column(String(48), nullable=True, default="")
    specialty = Column(String(160), nullable=True, default="")
    payable_balance = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# 11. purchase_orders
class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    id = Column(Integer, primary_key=True, index=True)
    po_no = Column(String(48), nullable=False, unique=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=False)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=False)
    created_by = Column(String(100), nullable=False)
    total_amount = Column(Float, nullable=False, default=0.0)
    paid_amount = Column(Float, nullable=False, default=0.0)
    due_amount = Column(Float, nullable=False, default=0.0)
    status = Column(String(32), nullable=False, default="completed")
    note = Column(String(255), nullable=True, default="")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    items = relationship("PurchaseItem", back_populates="purchase", cascade="all, delete-orphan")


# 12. purchase_items
class PurchaseItem(Base):
    __tablename__ = "purchase_items"

    id = Column(Integer, primary_key=True, index=True)
    purchase_id = Column(Integer, ForeignKey("purchase_orders.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(180), nullable=False)
    qty = Column(Float, nullable=False)
    unit = Column(String(24), nullable=False, default="bottle")
    unit_cost = Column(Float, nullable=False)
    batch_no = Column(String(64), nullable=True, default="")
    expiry_date = Column(Date, nullable=True)
    line_total = Column(Float, nullable=False)

    purchase = relationship("PurchaseOrder", back_populates="items")


# 13. sales
class Sale(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True)
    invoice_no = Column(String(48), nullable=False, unique=True, index=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=False)
    cashier_name = Column(String(120), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    subtotal = Column(Float, nullable=False, default=0.0)
    dispensing_consultation_fee = Column(Float, nullable=False, default=0.0)
    discount = Column(Float, nullable=False, default=0.0)
    tax_total = Column(Float, nullable=False, default=0.0)
    grand_total = Column(Float, nullable=False, default=0.0)
    total_cost = Column(Float, nullable=False, default=0.0)
    payment_method = Column(String(40), nullable=False, default="Cash")
    paid_amount = Column(Float, nullable=False, default=0.0)
    change_amount = Column(Float, nullable=False, default=0.0)
    status = Column(String(24), nullable=False, default="completed")  # completed / returned
    client_phone = Column(String(60), nullable=True, default="")
    dosage_note = Column(Text, nullable=True, default="")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    items = relationship("SaleItem", back_populates="sale", cascade="all, delete-orphan")


# 14. sale_items
class SaleItem(Base):
    __tablename__ = "sale_items"

    id = Column(Integer, primary_key=True, index=True)
    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(180), nullable=False)
    potency = Column(String(32), nullable=True, default="")
    barcode = Column(String(64), nullable=True, default="")
    qty = Column(Float, nullable=False)
    unit_label = Column(String(32), nullable=False, default="bottle")
    unit_price = Column(Float, nullable=False)
    cost_price = Column(Float, nullable=False, default=0.0)
    tax_rate = Column(Float, nullable=False, default=0.0)
    line_total = Column(Float, nullable=False)
    is_formula_component = Column(Boolean, nullable=False, default=False)

    sale = relationship("Sale", back_populates="items")


# 15. expenses
class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(64), nullable=False, default="Misc")
    # Rent / Electricity / Vials_Droppers_Packaging / Clinic_Supplies / Staff_Expenses / Misc
    amount = Column(Float, nullable=False, default=0.0)
    note = Column(String(255), nullable=True, default="")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# 16. audit_logs
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor = Column(String(100), nullable=False)
    action = Column(String(80), nullable=False, index=True)
    details = Column(Text, nullable=True, default="")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
