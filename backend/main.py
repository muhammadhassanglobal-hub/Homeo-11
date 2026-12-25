import io
import os
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import List, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from .auth import (
    create_session_token,
    get_current_user,
    hash_password,
    log_audit,
    require_roles,
    revoke_session_token,
    verify_password,
)
from .database import Base, SessionLocal, engine, get_db
from .models import (
    AuditLog,
    Branch,
    BranchStock,
    Customer,
    Expense,
    PrescriptionItem,
    PrescriptionTemplate,
    Product,
    PurchaseItem,
    PurchaseOrder,
    Sale,
    SaleItem,
    StockTransfer,
    StoreSetting,
    Supplier,
    User,
)
from .seed import seed_initial_data


def get_base_dir() -> Path:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS)
    return Path(__file__).resolve().parent.parent


BASE_DIR = get_base_dir()
FRONTEND_DIR = BASE_DIR / "frontend"

app = FastAPI(
    title="Nexora POS — Homeopathic Pharmacy & Clinic Edition v2.6",
    version="2.6.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()


if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


@app.get("/", include_in_schema=False)
def serve_index():
    index_path = FRONTEND_DIR / "index.html"
    if not index_path.exists():
        return {"message": "Nexora POS API is running. Frontend files not found."}
    return FileResponse(str(index_path))


@app.get("/favicon.ico", include_in_schema=False)
def serve_favicon():
    for candidate in (FRONTEND_DIR / "favicon.ico", BASE_DIR / "assets" / "app-icon.ico"):
        if candidate.exists():
            return FileResponse(str(candidate), media_type="image/x-icon")
    raise HTTPException(status_code=404, detail="Favicon not found")


@app.get("/icon.png", include_in_schema=False)
def serve_icon_png():
    for candidate in (FRONTEND_DIR / "icon.png", BASE_DIR / "assets" / "app-icon.png"):
        if candidate.exists():
            return FileResponse(str(candidate), media_type="image/png")
    raise HTTPException(status_code=404, detail="App icon not found")


@app.get("/manifest.json", include_in_schema=False)
def serve_manifest():
    manifest_path = FRONTEND_DIR / "manifest.json"
    if manifest_path.exists():
        return FileResponse(str(manifest_path), media_type="application/manifest+json")
    raise HTTPException(status_code=404, detail="Manifest not found")


# ==========================
# HELPERS
# ==========================
def parse_iso_date(val: Optional[str]) -> Optional[date]:
    if not val:
        return None
    try:
        return date.fromisoformat(val.strip()[:10])
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid date format: {val}. Use YYYY-MM-DD.")


def get_store_settings_row(db: Session) -> StoreSetting:
    settings = db.query(StoreSetting).first()
    if not settings:
        settings = StoreSetting()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def sync_product_total_stock(db: Session, product: Product) -> float:
    total = (
        db.query(func.coalesce(func.sum(BranchStock.stock_qty), 0.0))
        .filter(BranchStock.product_id == product.id)
        .scalar()
    )
    product.stock_qty = round(float(total or 0.0), 4)
    return product.stock_qty


def get_or_create_branch_stock(db: Session, branch_id: int, product_id: int) -> BranchStock:
    bs = (
        db.query(BranchStock)
        .filter(BranchStock.branch_id == branch_id, BranchStock.product_id == product_id)
        .first()
    )
    if not bs:
        bs = BranchStock(branch_id=branch_id, product_id=product_id, stock_qty=0.0)
        db.add(bs)
        db.flush()
    return bs


def compute_product_flags(p: Product, settings: StoreSetting, branch_qty: Optional[float] = None) -> dict:
    today = date.today()
    now = datetime.utcnow()
    qty_to_check = branch_qty if branch_qty is not None else float(p.stock_qty or 0.0)
    low_thresh = float(p.low_stock_alert if p.low_stock_alert is not None else settings.low_stock_default)
    is_out = qty_to_check <= 0
    is_low = (not is_out) and (qty_to_check <= low_thresh)

    expiry_status = "ok"
    days_to_expiry = None
    if p.expiry_date:
        days_to_expiry = (p.expiry_date - today).days
        if days_to_expiry < 0:
            expiry_status = "expired"
        elif days_to_expiry <= int(settings.near_expiry_days or 60):
            expiry_status = "near_expiry"

    slow_window = int(
        p.slow_stock_days_override
        if p.slow_stock_days_override is not None
        else (settings.slow_stock_days or 45)
    )
    days_since_sale = None
    is_slow = False
    if qty_to_check > 0:
        if p.last_sold_at is None:
            is_slow = True
        else:
            days_since_sale = (now - p.last_sold_at).days
            if days_since_sale >= slow_window:
                is_slow = True

    return {
        "is_out_of_stock": is_out,
        "is_low_stock": is_low,
        "expiry_status": expiry_status,
        "days_to_expiry": days_to_expiry,
        "is_slow_moving": is_slow,
        "days_since_last_sale": days_since_sale,
        "slow_threshold_days": slow_window,
    }


def serialize_product(
    p: Product,
    settings: StoreSetting,
    hide_cost: bool = False,
    branch_stock_qty: Optional[float] = None,
) -> dict:
    flags = compute_product_flags(p, settings, branch_stock_qty)
    return {
        "id": p.id,
        "sku": p.sku,
        "barcode": p.barcode,
        "name": p.name,
        "latin_or_botanical_name": p.latin_or_botanical_name or "",
        "alias_names": p.alias_names or "",
        "potency": p.potency,
        "category": p.category,
        "item_type": p.item_type,
        "unit": p.unit,
        "pack_size": p.pack_size or "",
        "rack_location": p.rack_location or "",
        "brand_or_manufacturer": p.brand_or_manufacturer or "",
        "batch_no": p.batch_no or "",
        "expiry_date": p.expiry_date.isoformat() if p.expiry_date else None,
        "cost_price": None if hide_cost else round(float(p.cost_price or 0.0), 2),
        "sale_price": round(float(p.sale_price or 0.0), 2),
        "tax_rate": round(float(p.tax_rate or 0.0), 2),
        "stock_qty": round(float(p.stock_qty or 0.0), 4),
        "branch_stock_qty": round(float(branch_stock_qty), 4) if branch_stock_qty is not None else round(float(p.stock_qty or 0.0), 4),
        "low_stock_alert": round(float(p.low_stock_alert or 0.0), 4),
        "slow_stock_days_override": p.slow_stock_days_override,
        "last_sold_at": p.last_sold_at.isoformat() if p.last_sold_at else None,
        "is_active": p.is_active,
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
        **flags,
    }


def serialize_settings(s: StoreSetting) -> dict:
    return {
        "id": s.id,
        "store_name": s.store_name,
        "tagline": s.tagline,
        "address": s.address,
        "phone": s.phone,
        "email": s.email,
        "license_no": s.license_no,
        "currency_symbol": s.currency_symbol,
        "default_tax_rate": s.default_tax_rate,
        "receipt_footer": s.receipt_footer,
        "low_stock_default": s.low_stock_default,
        "near_expiry_days": s.near_expiry_days,
        "slow_stock_days": s.slow_stock_days,
        "updated_at": s.updated_at.isoformat() if s.updated_at else None,
    }


# ==========================
# SCHEMAS
# ==========================
class LoginRequest(BaseModel):
    username: str
    password: str


class StoreSettingsUpdate(BaseModel):
    store_name: str = Field(..., min_length=2, max_length=160)
    tagline: str = ""
    address: str = ""
    phone: str = ""
    email: str = ""
    license_no: str = ""
    currency_symbol: str = "Rs."
    default_tax_rate: float = 0.0
    receipt_footer: str = ""
    low_stock_default: float = 10.0
    near_expiry_days: int = 60
    slow_stock_days: int = 45


class BranchCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=140)
    address: str = ""
    phone: str = ""
    tax_number: str = ""


class ProductCreate(BaseModel):
    sku: str
    barcode: str
    name: str
    latin_or_botanical_name: str = ""
    alias_names: str = ""
    potency: str = "30C"
    category: str = "Dilutions & Potencies"
    item_type: str = "sealed_bottle"
    unit: str = "bottle"
    pack_size: str = ""
    rack_location: str = ""
    brand_or_manufacturer: str = ""
    batch_no: str = ""
    expiry_date: Optional[str] = None
    cost_price: float = 0.0
    sale_price: float = 0.0
    tax_rate: float = 0.0
    stock_qty: float = 0.0
    branch_id: Optional[int] = None
    low_stock_alert: float = 10.0
    slow_stock_days_override: Optional[int] = None


class ProductUpdate(BaseModel):
    sku: Optional[str] = None
    barcode: Optional[str] = None
    name: Optional[str] = None
    latin_or_botanical_name: Optional[str] = None
    alias_names: Optional[str] = None
    potency: Optional[str] = None
    category: Optional[str] = None
    item_type: Optional[str] = None
    unit: Optional[str] = None
    pack_size: Optional[str] = None
    rack_location: Optional[str] = None
    brand_or_manufacturer: Optional[str] = None
    batch_no: Optional[str] = None
    expiry_date: Optional[str] = None
    cost_price: Optional[float] = None
    sale_price: Optional[float] = None
    tax_rate: Optional[float] = None
    stock_qty: Optional[float] = None
    branch_id: Optional[int] = None
    low_stock_alert: Optional[float] = None
    slow_stock_days_override: Optional[int] = None


class PrescriptionItemIn(BaseModel):
    product_id: int
    qty_in_product_unit: float = Field(..., gt=0)
    display_dose_label: str = ""


class PrescriptionCreate(BaseModel):
    code: str
    name: str
    category: str = "Acute_Remedy"
    default_dispensing_fee: float = 0.0
    dosage_instructions: str = ""
    items: List[PrescriptionItemIn] = Field(..., min_length=1)


class CustomerCreate(BaseModel):
    name: str
    phone: str = ""
    address: str = ""
    customer_type: str = "Regular_Patient"
    credit_limit: float = 0.0


class PaymentRecord(BaseModel):
    amount: float = Field(..., gt=0)
    note: str = ""


class SupplierCreate(BaseModel):
    name: str
    company: str = ""
    phone: str = ""
    specialty: str = ""


class PurchaseItemIn(BaseModel):
    product_id: int
    qty: float = Field(..., gt=0)
    unit_cost: float = Field(..., ge=0)
    batch_no: str = ""
    expiry_date: Optional[str] = None


class PurchaseCreate(BaseModel):
    supplier_id: int
    branch_id: int
    paid_amount: float = 0.0
    note: str = ""
    items: List[PurchaseItemIn] = Field(..., min_length=1)


class TransferCreate(BaseModel):
    from_branch_id: int
    to_branch_id: int
    product_id: int
    qty: float = Field(..., gt=0)
    note: str = ""


class SaleItemIn(BaseModel):
    product_id: int
    qty: float = Field(..., gt=0)
    unit_label: Optional[str] = None
    unit_price: Optional[float] = None
    tax_rate: Optional[float] = None
    is_formula_component: bool = False


class SaleCreate(BaseModel):
    branch_id: int
    customer_id: Optional[int] = None
    dispensing_consultation_fee: float = 0.0
    discount: float = 0.0
    payment_method: str = "Cash"
    paid_amount: float = 0.0
    dosage_note: str = ""
    items: List[SaleItemIn] = Field(..., min_length=1)


class ExpenseCreate(BaseModel):
    category: str = "Misc"
    amount: float = Field(..., gt=0)
    note: str = ""


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=64)
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=4, max_length=128)
    role: str = "cashier"
    branch_id: Optional[int] = None


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = None
    branch_id: Optional[int] = None


# ==========================
# PUBLIC BRANDING (FOR LOGIN SCREEN)
# ==========================
@app.get("/api/public/branding")
def get_public_branding(db: Session = Depends(get_db)):
    s = get_store_settings_row(db)
    return {
        "product_name": "Nexora POS",
        "edition": "Homeopathic Pharmacy & Clinic Edition v2.6",
        "store_name": s.store_name,
        "tagline": s.tagline,
    }


# ==========================
# AUTHENTICATION
# ==========================
@app.post("/api/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username.strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="This user account is disabled. Contact Admin.")

    token = create_session_token(user.id)
    log_audit(db, user.username, "LOGIN", f"User {user.username} ({user.role}) signed in.")
    db.commit()

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "full_name": user.full_name,
            "role": user.role,
            "branch_id": user.branch_id,
            "is_active": user.is_active,
        },
    }


@app.post("/api/auth/logout")
def logout(
    authorization: Optional[str] = Header(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if authorization and " " in authorization:
        token = authorization.split(" ", 1)[1].strip()
        revoke_session_token(token)
    log_audit(db, current_user.username, "LOGOUT", f"User {current_user.username} signed out.")
    db.commit()
    return {"status": "ok"}


@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "full_name": current_user.full_name,
        "role": current_user.role,
        "branch_id": current_user.branch_id,
        "is_active": current_user.is_active,
    }


# ==========================
# STORE SETTINGS
# ==========================
@app.get("/api/settings")
def get_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return serialize_settings(get_store_settings_row(db))


@app.put("/api/settings")
def update_settings(
    payload: StoreSettingsUpdate,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    s = get_store_settings_row(db)
    s.store_name = payload.store_name.strip()
    s.tagline = payload.tagline.strip()
    s.address = payload.address.strip()
    s.phone = payload.phone.strip()
    s.email = payload.email.strip()
    s.license_no = payload.license_no.strip()
    s.currency_symbol = payload.currency_symbol.strip() or "Rs."
    s.default_tax_rate = float(payload.default_tax_rate)
    s.receipt_footer = payload.receipt_footer.strip()
    s.low_stock_default = float(payload.low_stock_default)
    s.near_expiry_days = max(1, int(payload.near_expiry_days))
    s.slow_stock_days = max(1, int(payload.slow_stock_days))
    s.updated_at = datetime.utcnow()

    log_audit(
        db,
        current_user.username,
        "UPDATE_STORE_SETTINGS",
        f"Updated store profile to '{s.store_name}', expiry alert={s.near_expiry_days}d, slow alert={s.slow_stock_days}d.",
    )
    db.commit()
    db.refresh(s)
    return serialize_settings(s)


# ==========================
# ALERTS SUMMARY (NAVBAR BADGE)
# ==========================
@app.get("/api/alerts")
def get_alerts(
    branch_id: Optional[int] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_store_settings_row(db)
    products = db.query(Product).filter(Product.is_active == True).all()

    bs_map = {}
    if branch_id:
        for bs in db.query(BranchStock).filter(BranchStock.branch_id == branch_id).all():
            bs_map[bs.product_id] = bs.stock_qty

    low_items = []
    slow_items = []
    expiry_items = []

    for p in products:
        qty = bs_map.get(p.id, 0.0) if branch_id else float(p.stock_qty or 0.0)
        flags = compute_product_flags(p, settings, qty)
        if flags["is_low_stock"] or flags["is_out_of_stock"]:
            low_items.append({
                "id": p.id,
                "name": p.name,
                "potency": p.potency,
                "qty": round(qty, 2),
                "unit": p.unit,
                "out_of_stock": flags["is_out_of_stock"],
            })
        if flags["is_slow_moving"]:
            slow_items.append({
                "id": p.id,
                "name": p.name,
                "potency": p.potency,
                "qty": round(qty, 2),
                "unit": p.unit,
                "days_since_last_sale": flags["days_since_last_sale"],
            })
        if flags["expiry_status"] in ("expired", "near_expiry"):
            expiry_items.append({
                "id": p.id,
                "name": p.name,
                "potency": p.potency,
                "batch_no": p.batch_no or "",
                "expiry_date": p.expiry_date.isoformat() if p.expiry_date else None,
                "days_to_expiry": flags["days_to_expiry"],
                "status": flags["expiry_status"],
            })

    return {
        "total_alerts": len(low_items) + len(slow_items) + len(expiry_items),
        "low_stock_count": len(low_items),
        "slow_moving_count": len(slow_items),
        "expiry_count": len(expiry_items),
        "low_stock_preview": low_items[:5],
        "slow_moving_preview": slow_items[:5],
        "expiry_preview": expiry_items[:5],
    }


# ==========================
# BRANCHES & TRANSFERS
# ==========================
@app.get("/api/branches")
def list_branches(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    branches = db.query(Branch).order_by(Branch.id.asc()).all()
    return [
        {
            "id": b.id,
            "name": b.name,
            "address": b.address or "",
            "phone": b.phone or "",
            "tax_number": b.tax_number or "",
            "created_at": b.created_at.isoformat() if b.created_at else None,
        }
        for b in branches
    ]


@app.post("/api/branches", status_code=201)
def create_branch(
    payload: BranchCreate,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    exists = db.query(Branch).filter(Branch.name == payload.name.strip()).first()
    if exists:
        raise HTTPException(status_code=400, detail="A branch with this name already exists.")
    branch = Branch(
        name=payload.name.strip(),
        address=payload.address.strip(),
        phone=payload.phone.strip(),
        tax_number=payload.tax_number.strip(),
    )
    db.add(branch)
    db.flush()

    # Initialize zero branch stock for all existing products
    for p in db.query(Product).all():
        db.add(BranchStock(branch_id=branch.id, product_id=p.id, stock_qty=0.0))

    log_audit(db, current_user.username, "CREATE_BRANCH", f"Created branch '{branch.name}'.")
    db.commit()
    db.refresh(branch)
    return {"id": branch.id, "name": branch.name, "address": branch.address, "phone": branch.phone}


@app.get("/api/branches/stock")
def get_branch_stock_matrix(
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    branches = db.query(Branch).order_by(Branch.id.asc()).all()
    products = db.query(Product).filter(Product.is_active == True).order_by(Product.name.asc()).all()
    bs_rows = db.query(BranchStock).all()
    bs_lookup = {(bs.branch_id, bs.product_id): round(float(bs.stock_qty or 0.0), 4) for bs in bs_rows}

    matrix = []
    for p in products:
        per_branch = {}
        total = 0.0
        for b in branches:
            q = bs_lookup.get((b.id, p.id), 0.0)
            per_branch[str(b.id)] = q
            total += q
        matrix.append({
            "product_id": p.id,
            "sku": p.sku,
            "name": p.name,
            "potency": p.potency,
            "unit": p.unit,
            "rack_location": p.rack_location or "",
            "branch_stocks": per_branch,
            "total_stock": round(total, 4),
        })

    return {
        "branches": [{"id": b.id, "name": b.name} for b in branches],
        "items": matrix,
    }


@app.get("/api/transfers")
def list_transfers(
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    branches = {b.id: b.name for b in db.query(Branch).all()}
    transfers = db.query(StockTransfer).order_by(StockTransfer.id.desc()).limit(200).all()
    return [
        {
            "id": t.id,
            "transfer_no": t.transfer_no,
            "from_branch_id": t.from_branch_id,
            "from_branch_name": branches.get(t.from_branch_id, f"Branch #{t.from_branch_id}"),
            "to_branch_id": t.to_branch_id,
            "to_branch_name": branches.get(t.to_branch_id, f"Branch #{t.to_branch_id}"),
            "product_id": t.product_id,
            "product_name": t.product_name,
            "qty": round(float(t.qty), 4),
            "unit": t.unit,
            "transferred_by": t.transferred_by,
            "note": t.note or "",
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t in transfers
    ]


@app.post("/api/transfers", status_code=201)
def create_transfer(
    payload: TransferCreate,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    if payload.from_branch_id == payload.to_branch_id:
        raise HTTPException(status_code=400, detail="Source and destination branches must be different.")

    from_b = db.query(Branch).filter(Branch.id == payload.from_branch_id).first()
    to_b = db.query(Branch).filter(Branch.id == payload.to_branch_id).first()
    product = db.query(Product).filter(Product.id == payload.product_id, Product.is_active == True).first()
    if not from_b or not to_b:
        raise HTTPException(status_code=404, detail="Selected branch not found.")
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    from_bs = get_or_create_branch_stock(db, from_b.id, product.id)
    if from_bs.stock_qty < payload.qty:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient stock in {from_b.name}. Available: {from_bs.stock_qty} {product.unit}.",
        )
    to_bs = get_or_create_branch_stock(db, to_b.id, product.id)

    from_bs.stock_qty = round(from_bs.stock_qty - payload.qty, 4)
    to_bs.stock_qty = round(to_bs.stock_qty + payload.qty, 4)
    sync_product_total_stock(db, product)

    transfer_no = f"TRF-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
    trf = StockTransfer(
        transfer_no=transfer_no,
        from_branch_id=from_b.id,
        to_branch_id=to_b.id,
        product_id=product.id,
        product_name=product.name,
        qty=payload.qty,
        unit=product.unit,
        transferred_by=current_user.full_name,
        note=payload.note.strip(),
    )
    db.add(trf)
    log_audit(
        db,
        current_user.username,
        "STOCK_TRANSFER",
        f"{transfer_no}: {payload.qty} {product.unit} of {product.name} from '{from_b.name}' to '{to_b.name}'.",
    )
    db.commit()
    db.refresh(trf)
    return {"id": trf.id, "transfer_no": trf.transfer_no, "status": "completed"}


# ==========================
# PRODUCTS (HOMEOPATHIC INVENTORY)
# ==========================
@app.get("/api/products")
def list_products(
    branch_id: Optional[int] = Query(default=None),
    search: Optional[str] = Query(default=None),
    filter_type: Optional[str] = Query(default=None),
    include_inactive: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_store_settings_row(db)
    hide_cost = current_user.role == "cashier"

    q = db.query(Product)
    if not include_inactive:
        q = q.filter(Product.is_active == True)
    products = q.order_by(Product.name.asc()).all()

    bs_map = {}
    if branch_id:
        for bs in db.query(BranchStock).filter(BranchStock.branch_id == branch_id).all():
            bs_map[bs.product_id] = bs.stock_qty

    term = (search or "").strip().lower()
    results = []
    for p in products:
        if term:
            haystack = " ".join([
                p.sku or "",
                p.barcode or "",
                p.name or "",
                p.latin_or_botanical_name or "",
                p.alias_names or "",
                p.potency or "",
                p.category or "",
                p.brand_or_manufacturer or "",
                p.batch_no or "",
                p.rack_location or "",
            ]).lower()
            if term not in haystack:
                continue

        b_qty = bs_map.get(p.id, 0.0) if branch_id else None
        data = serialize_product(p, settings, hide_cost=hide_cost, branch_stock_qty=b_qty)

        if filter_type and filter_type != "all":
            if filter_type == "low_stock" and not data["is_low_stock"]:
                continue
            elif filter_type == "out_of_stock" and not data["is_out_of_stock"]:
                continue
            elif filter_type == "slow_moving" and not data["is_slow_moving"]:
                continue
            elif filter_type == "near_expiry" and data["expiry_status"] != "near_expiry":
                continue
            elif filter_type == "expired" and data["expiry_status"] != "expired":
                continue
            elif filter_type == "mother_tinctures" and "mother tincture" not in (p.category or "").lower():
                continue
            elif filter_type == "dilutions" and "dilution" not in (p.category or "").lower():
                continue
            elif filter_type == "patent_drops" and "patent" not in (p.category or "").lower():
                continue

        results.append(data)

    return results


@app.post("/api/products", status_code=201)
def create_product(
    payload: ProductCreate,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    if db.query(Product).filter(Product.sku == payload.sku.strip()).first():
        raise HTTPException(status_code=400, detail="SKU already exists.")
    if db.query(Product).filter(Product.barcode == payload.barcode.strip()).first():
        raise HTTPException(status_code=400, detail="Barcode already exists.")

    exp_date = parse_iso_date(payload.expiry_date)
    p = Product(
        sku=payload.sku.strip(),
        barcode=payload.barcode.strip(),
        name=payload.name.strip(),
        latin_or_botanical_name=payload.latin_or_botanical_name.strip(),
        alias_names=payload.alias_names.strip(),
        potency=payload.potency.strip(),
        category=payload.category.strip(),
        item_type=payload.item_type.strip(),
        unit=payload.unit.strip(),
        pack_size=payload.pack_size.strip(),
        rack_location=payload.rack_location.strip(),
        brand_or_manufacturer=payload.brand_or_manufacturer.strip(),
        batch_no=payload.batch_no.strip(),
        expiry_date=exp_date,
        cost_price=float(payload.cost_price),
        sale_price=float(payload.sale_price),
        tax_rate=float(payload.tax_rate),
        stock_qty=float(payload.stock_qty),
        low_stock_alert=float(payload.low_stock_alert),
        slow_stock_days_override=payload.slow_stock_days_override,
    )
    db.add(p)
    db.flush()

    branches = db.query(Branch).order_by(Branch.id.asc()).all()
    target_branch_id = payload.branch_id or (branches[0].id if branches else None)
    for b in branches:
        qty = float(payload.stock_qty) if b.id == target_branch_id else 0.0
        db.add(BranchStock(branch_id=b.id, product_id=p.id, stock_qty=qty))

    sync_product_total_stock(db, p)
    log_audit(db, current_user.username, "ADD_PRODUCT", f"Added product '{p.name}' ({p.potency}) SKU={p.sku}.")
    db.commit()
    db.refresh(p)
    return serialize_product(p, get_store_settings_row(db))


@app.put("/api/products/{product_id}")
def update_product(
    product_id: int,
    payload: ProductUpdate,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found.")

    update_data = payload.model_dump(exclude_unset=True)
    branch_id = update_data.pop("branch_id", None)
    new_stock_qty = update_data.pop("stock_qty", None)

    if "sku" in update_data and update_data["sku"] != p.sku:
        if db.query(Product).filter(Product.sku == update_data["sku"], Product.id != p.id).first():
            raise HTTPException(status_code=400, detail="SKU already in use.")
    if "barcode" in update_data and update_data["barcode"] != p.barcode:
        if db.query(Product).filter(Product.barcode == update_data["barcode"], Product.id != p.id).first():
            raise HTTPException(status_code=400, detail="Barcode already in use.")

    if "expiry_date" in update_data:
        update_data["expiry_date"] = parse_iso_date(update_data["expiry_date"])

    for k, v in update_data.items():
        setattr(p, k, v)

    if new_stock_qty is not None:
        target_bid = branch_id
        if not target_bid:
            first_b = db.query(Branch).order_by(Branch.id.asc()).first()
            target_bid = first_b.id if first_b else None
        if target_bid:
            bs = get_or_create_branch_stock(db, target_bid, p.id)
            bs.stock_qty = round(float(new_stock_qty), 4)
            sync_product_total_stock(db, p)
        else:
            p.stock_qty = round(float(new_stock_qty), 4)

    p.updated_at = datetime.utcnow()
    log_audit(db, current_user.username, "EDIT_PRODUCT", f"Updated product '{p.name}' (ID={p.id}).")
    db.commit()
    db.refresh(p)
    return serialize_product(p, get_store_settings_row(db))


@app.delete("/api/products/{product_id}")
def archive_product(
    product_id: int,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found.")
    p.is_active = False
    p.updated_at = datetime.utcnow()
    log_audit(db, current_user.username, "ARCHIVE_PRODUCT", f"Archived product '{p.name}' (SKU={p.sku}).")
    db.commit()
    return {"status": "archived", "id": p.id}


# ==========================
# PRESCRIPTION TEMPLATES & COMPOUNDING FORMULAS
# ==========================
@app.get("/api/prescriptions")
def list_prescriptions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    hide_cost = current_user.role == "cashier"
    templates = (
        db.query(PrescriptionTemplate)
        .filter(PrescriptionTemplate.is_active == True)
        .order_by(PrescriptionTemplate.id.asc())
        .all()
    )
    prod_map = {p.id: p for p in db.query(Product).all()}
    out = []
    for t in templates:
        total_cost = 0.0
        total_retail = 0.0
        items_data = []
        for it in t.items:
            p = prod_map.get(it.product_id)
            unit_cost = float(p.cost_price) if p else 0.0
            unit_price = float(p.sale_price) if p else 0.0
            line_cost = unit_cost * float(it.qty_in_product_unit)
            line_retail = unit_price * float(it.qty_in_product_unit)
            total_cost += line_cost
            total_retail += line_retail
            items_data.append({
                "id": it.id,
                "product_id": it.product_id,
                "product_name": it.product_name,
                "potency": it.potency,
                "qty_in_product_unit": round(float(it.qty_in_product_unit), 4),
                "display_dose_label": it.display_dose_label or "",
                "unit": p.unit if p else "unit",
                "unit_price": round(unit_price, 2),
                "unit_cost": None if hide_cost else round(unit_cost, 2),
            })

        suggested_total = total_retail + float(t.default_dispensing_fee or 0.0)
        profit = suggested_total - total_cost
        margin_pct = (profit / suggested_total * 100.0) if suggested_total > 0 else 0.0

        out.append({
            "id": t.id,
            "code": t.code,
            "name": t.name,
            "category": t.category,
            "default_dispensing_fee": round(float(t.default_dispensing_fee or 0.0), 2),
            "dosage_instructions": t.dosage_instructions or "",
            "ingredient_cost": None if hide_cost else round(total_cost, 2),
            "suggested_retail": round(suggested_total, 2),
            "estimated_profit": None if hide_cost else round(profit, 2),
            "margin_pct": None if hide_cost else round(margin_pct, 1),
            "items": items_data,
        })
    return out


@app.post("/api/prescriptions", status_code=201)
def create_prescription(
    payload: PrescriptionCreate,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    if db.query(PrescriptionTemplate).filter(PrescriptionTemplate.code == payload.code.strip()).first():
        raise HTTPException(status_code=400, detail="Prescription formula code already exists.")

    t = PrescriptionTemplate(
        code=payload.code.strip(),
        name=payload.name.strip(),
        category=payload.category.strip(),
        default_dispensing_fee=float(payload.default_dispensing_fee),
        dosage_instructions=payload.dosage_instructions.strip(),
        is_active=True,
    )
    db.add(t)
    db.flush()

    for it in payload.items:
        p = db.query(Product).filter(Product.id == it.product_id, Product.is_active == True).first()
        if not p:
            raise HTTPException(status_code=404, detail=f"Product ID {it.product_id} not found.")
        db.add(
            PrescriptionItem(
                template_id=t.id,
                product_id=p.id,
                product_name=p.name,
                potency=p.potency,
                qty_in_product_unit=float(it.qty_in_product_unit),
                display_dose_label=it.display_dose_label.strip() or f"{it.qty_in_product_unit} {p.unit}",
            )
        )

    log_audit(db, current_user.username, "CREATE_PRESCRIPTION", f"Created formula '{t.name}' ({t.code}).")
    db.commit()
    return {"id": t.id, "code": t.code, "name": t.name}


@app.put("/api/prescriptions/{template_id}")
def update_prescription(
    template_id: int,
    payload: PrescriptionCreate,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    t = db.query(PrescriptionTemplate).filter(PrescriptionTemplate.id == template_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Prescription template not found.")

    if payload.code.strip() != t.code:
        if db.query(PrescriptionTemplate).filter(PrescriptionTemplate.code == payload.code.strip(), PrescriptionTemplate.id != t.id).first():
            raise HTTPException(status_code=400, detail="Formula code already exists.")

    t.code = payload.code.strip()
    t.name = payload.name.strip()
    t.category = payload.category.strip()
    t.default_dispensing_fee = float(payload.default_dispensing_fee)
    t.dosage_instructions = payload.dosage_instructions.strip()

    db.query(PrescriptionItem).filter(PrescriptionItem.template_id == t.id).delete()
    for it in payload.items:
        p = db.query(Product).filter(Product.id == it.product_id, Product.is_active == True).first()
        if not p:
            raise HTTPException(status_code=404, detail=f"Product ID {it.product_id} not found.")
        db.add(
            PrescriptionItem(
                template_id=t.id,
                product_id=p.id,
                product_name=p.name,
                potency=p.potency,
                qty_in_product_unit=float(it.qty_in_product_unit),
                display_dose_label=it.display_dose_label.strip() or f"{it.qty_in_product_unit} {p.unit}",
            )
        )

    log_audit(db, current_user.username, "UPDATE_PRESCRIPTION", f"Updated formula '{t.name}' ({t.code}).")
    db.commit()
    return {"id": t.id, "code": t.code, "name": t.name}


@app.delete("/api/prescriptions/{template_id}")
def delete_prescription(
    template_id: int,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    t = db.query(PrescriptionTemplate).filter(PrescriptionTemplate.id == template_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Prescription template not found.")
    t.is_active = False
    log_audit(db, current_user.username, "DELETE_PRESCRIPTION", f"Archived formula '{t.name}' ({t.code}).")
    db.commit()
    return {"status": "deleted", "id": t.id}


# ==========================
# CUSTOMERS & CREDIT LEDGER
# ==========================
@app.get("/api/customers")
def list_customers(
    search: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    customers = db.query(Customer).order_by(Customer.id.asc()).all()
    term = (search or "").strip().lower()
    out = []
    for c in customers:
        if term and term not in f"{c.name} {c.phone} {c.address} {c.customer_type}".lower():
            continue
        out.append({
            "id": c.id,
            "name": c.name,
            "phone": c.phone or "",
            "address": c.address or "",
            "customer_type": c.customer_type,
            "credit_limit": round(float(c.credit_limit or 0.0), 2),
            "credit_balance": round(float(c.credit_balance or 0.0), 2),
            "created_at": c.created_at.isoformat() if c.created_at else None,
        })
    return out


@app.post("/api/customers", status_code=201)
def create_customer(
    payload: CustomerCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = Customer(
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        address=payload.address.strip(),
        customer_type=payload.customer_type.strip(),
        credit_limit=float(payload.credit_limit),
        credit_balance=0.0,
    )
    db.add(c)
    log_audit(db, current_user.username, "ADD_CUSTOMER", f"Added customer '{c.name}' ({c.customer_type}).")
    db.commit()
    db.refresh(c)
    return {"id": c.id, "name": c.name, "phone": c.phone, "customer_type": c.customer_type}


@app.post("/api/customers/{customer_id}/payment")
def receive_customer_payment(
    customer_id: int,
    payload: PaymentRecord,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found.")
    c.credit_balance = round(max(0.0, float(c.credit_balance or 0.0) - float(payload.amount)), 2)
    log_audit(
        db,
        current_user.username,
        "CUSTOMER_PAYMENT",
        f"Received {payload.amount} from '{c.name}'. New balance: {c.credit_balance}. Note: {payload.note}",
    )
    db.commit()
    return {"id": c.id, "credit_balance": c.credit_balance}


# ==========================
# SUPPLIERS & PURCHASES (STOCK-IN)
# ==========================
@app.get("/api/suppliers")
def list_suppliers(
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    suppliers = db.query(Supplier).order_by(Supplier.id.asc()).all()
    return [
        {
            "id": s.id,
            "name": s.name,
            "company": s.company or "",
            "phone": s.phone or "",
            "specialty": s.specialty or "",
            "payable_balance": round(float(s.payable_balance or 0.0), 2),
            "created_at": s.created_at.isoformat() if s.created_at else None,
        }
        for s in suppliers
    ]


@app.post("/api/suppliers", status_code=201)
def create_supplier(
    payload: SupplierCreate,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    s = Supplier(
        name=payload.name.strip(),
        company=payload.company.strip(),
        phone=payload.phone.strip(),
        specialty=payload.specialty.strip(),
        payable_balance=0.0,
    )
    db.add(s)
    log_audit(db, current_user.username, "ADD_SUPPLIER", f"Added supplier '{s.name}'.")
    db.commit()
    db.refresh(s)
    return {"id": s.id, "name": s.name}


@app.post("/api/suppliers/{supplier_id}/payment")
def record_supplier_payment(
    supplier_id: int,
    payload: PaymentRecord,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    s = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Supplier not found.")
    s.payable_balance = round(max(0.0, float(s.payable_balance or 0.0) - float(payload.amount)), 2)
    log_audit(
        db,
        current_user.username,
        "SUPPLIER_PAYMENT",
        f"Paid {payload.amount} to supplier '{s.name}'. New payable: {s.payable_balance}. Note: {payload.note}",
    )
    db.commit()
    return {"id": s.id, "payable_balance": s.payable_balance}


@app.get("/api/purchases")
def list_purchases(
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    sup_map = {s.id: s.name for s in db.query(Supplier).all()}
    br_map = {b.id: b.name for b in db.query(Branch).all()}
    orders = db.query(PurchaseOrder).order_by(PurchaseOrder.id.desc()).limit(200).all()
    return [
        {
            "id": po.id,
            "po_no": po.po_no,
            "supplier_id": po.supplier_id,
            "supplier_name": sup_map.get(po.supplier_id, f"Supplier #{po.supplier_id}"),
            "branch_id": po.branch_id,
            "branch_name": br_map.get(po.branch_id, f"Branch #{po.branch_id}"),
            "created_by": po.created_by,
            "total_amount": round(float(po.total_amount), 2),
            "paid_amount": round(float(po.paid_amount), 2),
            "due_amount": round(float(po.due_amount), 2),
            "status": po.status,
            "note": po.note or "",
            "created_at": po.created_at.isoformat() if po.created_at else None,
            "items_count": len(po.items),
        }
        for po in orders
    ]


@app.post("/api/purchases", status_code=201)
def create_purchase_order(
    payload: PurchaseCreate,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    supplier = db.query(Supplier).filter(Supplier.id == payload.supplier_id).first()
    branch = db.query(Branch).filter(Branch.id == payload.branch_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found.")
    if not branch:
        raise HTTPException(status_code=404, detail="Branch not found.")

    po_no = f"PO-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
    po = PurchaseOrder(
        po_no=po_no,
        supplier_id=supplier.id,
        branch_id=branch.id,
        created_by=current_user.full_name,
        paid_amount=float(payload.paid_amount),
        note=payload.note.strip(),
        status="completed",
    )
    db.add(po)
    db.flush()

    total_amount = 0.0
    for it in payload.items:
        p = db.query(Product).filter(Product.id == it.product_id, Product.is_active == True).first()
        if not p:
            raise HTTPException(status_code=404, detail=f"Product ID {it.product_id} not found.")
        line_total = round(float(it.qty) * float(it.unit_cost), 2)
        total_amount += line_total
        exp_date = parse_iso_date(it.expiry_date)

        db.add(
            PurchaseItem(
                purchase_id=po.id,
                product_id=p.id,
                product_name=p.name,
                qty=float(it.qty),
                unit=p.unit,
                unit_cost=float(it.unit_cost),
                batch_no=it.batch_no.strip() or p.batch_no or "",
                expiry_date=exp_date or p.expiry_date,
                line_total=line_total,
            )
        )

        # Update product latest cost, batch, expiry & branch stock
        p.cost_price = float(it.unit_cost)
        if it.batch_no.strip():
            p.batch_no = it.batch_no.strip()
        if exp_date:
            p.expiry_date = exp_date
        p.updated_at = datetime.utcnow()

        bs = get_or_create_branch_stock(db, branch.id, p.id)
        bs.stock_qty = round(float(bs.stock_qty or 0.0) + float(it.qty), 4)
        sync_product_total_stock(db, p)

    po.total_amount = round(total_amount, 2)
    po.due_amount = round(max(0.0, po.total_amount - float(payload.paid_amount)), 2)
    supplier.payable_balance = round(float(supplier.payable_balance or 0.0) + po.due_amount, 2)

    log_audit(
        db,
        current_user.username,
        "PURCHASE_ORDER",
        f"{po_no}: Total={po.total_amount}, Paid={po.paid_amount}, Due={po.due_amount} from '{supplier.name}' into '{branch.name}'.",
    )
    db.commit()
    return {"id": po.id, "po_no": po.po_no, "total_amount": po.total_amount, "due_amount": po.due_amount}


# ==========================
# SALES & RETURNS
# ==========================
def serialize_sale(s: Sale, cust_map: dict, br_map: dict, hide_cost: bool = False) -> dict:
    return {
        "id": s.id,
        "invoice_no": s.invoice_no,
        "branch_id": s.branch_id,
        "branch_name": br_map.get(s.branch_id, f"Branch #{s.branch_id}"),
        "cashier_name": s.cashier_name,
        "customer_id": s.customer_id,
        "customer_name": cust_map.get(s.customer_id, {}).get("name", "Walk-in Patient"),
        "customer_phone": cust_map.get(s.customer_id, {}).get("phone", ""),
        "subtotal": round(float(s.subtotal), 2),
        "dispensing_consultation_fee": round(float(s.dispensing_consultation_fee), 2),
        "discount": round(float(s.discount), 2),
        "tax_total": round(float(s.tax_total), 2),
        "grand_total": round(float(s.grand_total), 2),
        "total_cost": None if hide_cost else round(float(s.total_cost), 2),
        "payment_method": s.payment_method,
        "paid_amount": round(float(s.paid_amount), 2),
        "change_amount": round(float(s.change_amount), 2),
        "status": s.status,
        "dosage_note": s.dosage_note or "",
        "created_at": s.created_at.isoformat() if s.created_at else None,
        "items": [
            {
                "id": it.id,
                "product_id": it.product_id,
                "product_name": it.product_name,
                "potency": it.potency or "",
                "barcode": it.barcode or "",
                "qty": round(float(it.qty), 4),
                "unit_label": it.unit_label,
                "unit_price": round(float(it.unit_price), 2),
                "cost_price": None if hide_cost else round(float(it.cost_price), 2),
                "tax_rate": round(float(it.tax_rate), 2),
                "line_total": round(float(it.line_total), 2),
                "is_formula_component": it.is_formula_component,
            }
            for it in s.items
        ],
    }


@app.get("/api/sales")
def list_sales(
    limit: int = Query(default=150, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    hide_cost = current_user.role == "cashier"
    cust_map = {c.id: {"name": c.name, "phone": c.phone or ""} for c in db.query(Customer).all()}
    br_map = {b.id: b.name for b in db.query(Branch).all()}
    sales = db.query(Sale).order_by(Sale.id.desc()).limit(limit).all()
    return [serialize_sale(s, cust_map, br_map, hide_cost=hide_cost) for s in sales]


@app.get("/api/sales/{sale_id}")
def get_sale(
    sale_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    s = db.query(Sale).filter(Sale.id == sale_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Invoice not found.")
    cust_map = {c.id: {"name": c.name, "phone": c.phone or ""} for c in db.query(Customer).all()}
    br_map = {b.id: b.name for b in db.query(Branch).all()}
    return serialize_sale(s, cust_map, br_map, hide_cost=(current_user.role == "cashier"))


@app.post("/api/sales", status_code=201)
def create_sale(
    payload: SaleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    branch = db.query(Branch).filter(Branch.id == payload.branch_id).first()
    if not branch:
        raise HTTPException(status_code=404, detail="Selected branch not found.")

    customer = None
    if payload.customer_id:
        customer = db.query(Customer).filter(Customer.id == payload.customer_id).first()
    if not customer:
        customer = db.query(Customer).order_by(Customer.id.asc()).first()

    subtotal = 0.0
    tax_total = 0.0
    total_cost = 0.0
    prepared_items = []
    now = datetime.utcnow()

    # Validate stock & compute totals
    for it in payload.items:
        p = db.query(Product).filter(Product.id == it.product_id, Product.is_active == True).first()
        if not p:
            raise HTTPException(status_code=404, detail=f"Product ID {it.product_id} not found.")
        bs = get_or_create_branch_stock(db, branch.id, p.id)
        if bs.stock_qty + 1e-6 < float(it.qty):
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {p.name} in {branch.name}. Available: {round(bs.stock_qty, 2)} {p.unit}.",
            )

        unit_price = float(it.unit_price) if it.unit_price is not None else float(p.sale_price)
        tax_rate = float(it.tax_rate) if it.tax_rate is not None else float(p.tax_rate)
        line_sub = unit_price * float(it.qty)
        line_tax = line_sub * (tax_rate / 100.0)
        line_total = round(line_sub + line_tax, 2)

        subtotal += line_sub
        tax_total += line_tax
        total_cost += float(p.cost_price) * float(it.qty)

        prepared_items.append((p, bs, it, unit_price, tax_rate, line_total))

    dispensing_fee = max(0.0, float(payload.dispensing_consultation_fee or 0.0))
    discount = max(0.0, float(payload.discount or 0.0))
    grand_total = round(max(0.0, subtotal + tax_total + dispensing_fee - discount), 2)

    paid_amount = float(payload.paid_amount or 0.0)
    if payload.payment_method == "Credit Account":
        change_amount = 0.0
        unpaid = max(0.0, grand_total - paid_amount)
    else:
        change_amount = round(max(0.0, paid_amount - grand_total), 2)
        unpaid = max(0.0, grand_total - paid_amount)

    invoice_no = f"INV-{now.strftime('%Y%m%d-%H%M%S')}"
    sale = Sale(
        invoice_no=invoice_no,
        branch_id=branch.id,
        cashier_name=current_user.full_name,
        customer_id=customer.id if customer else None,
        subtotal=round(subtotal, 2),
        dispensing_consultation_fee=round(dispensing_fee, 2),
        discount=round(discount, 2),
        tax_total=round(tax_total, 2),
        grand_total=grand_total,
        total_cost=round(total_cost, 2),
        payment_method=payload.payment_method,
        paid_amount=round(paid_amount, 2),
        change_amount=change_amount,
        status="completed",
        dosage_note=payload.dosage_note.strip(),
        created_at=now,
    )
    db.add(sale)
    db.flush()

    for p, bs, it, unit_price, tax_rate, line_total in prepared_items:
        bs.stock_qty = round(max(0.0, float(bs.stock_qty) - float(it.qty)), 4)
        p.last_sold_at = now
        sync_product_total_stock(db, p)
        db.add(
            SaleItem(
                sale_id=sale.id,
                product_id=p.id,
                product_name=p.name,
                potency=p.potency,
                barcode=p.barcode,
                qty=float(it.qty),
                unit_label=it.unit_label or p.unit,
                unit_price=round(unit_price, 2),
                cost_price=round(float(p.cost_price), 2),
                tax_rate=round(tax_rate, 2),
                line_total=line_total,
                is_formula_component=bool(it.is_formula_component),
            )
        )

    if unpaid > 0 and customer:
        customer.credit_balance = round(float(customer.credit_balance or 0.0) + unpaid, 2)

    log_audit(
        db,
        current_user.username,
        "SALE_CHECKOUT",
        f"{invoice_no}: Total={grand_total}, Method={payload.payment_method}, Branch='{branch.name}'.",
    )
    db.commit()
    db.refresh(sale)

    cust_map = {customer.id: {"name": customer.name, "phone": customer.phone or ""}} if customer else {}
    br_map = {branch.id: branch.name}
    return serialize_sale(sale, cust_map, br_map, hide_cost=(current_user.role == "cashier"))


@app.post("/api/sales/{sale_id}/return")
def return_sale(
    sale_id: int,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Invoice not found.")
    if sale.status == "returned":
        raise HTTPException(status_code=400, detail="This invoice has already been returned.")

    for it in sale.items:
        p = db.query(Product).filter(Product.id == it.product_id).first()
        if p:
            bs = get_or_create_branch_stock(db, sale.branch_id, p.id)
            bs.stock_qty = round(float(bs.stock_qty or 0.0) + float(it.qty), 4)
            sync_product_total_stock(db, p)

    # Reverse unpaid credit if applicable
    unpaid = max(0.0, float(sale.grand_total) - float(sale.paid_amount))
    if unpaid > 0 and sale.customer_id:
        c = db.query(Customer).filter(Customer.id == sale.customer_id).first()
        if c:
            c.credit_balance = round(max(0.0, float(c.credit_balance or 0.0) - unpaid), 2)

    sale.status = "returned"
    log_audit(
        db,
        current_user.username,
        "SALE_RETURN",
        f"Returned invoice {sale.invoice_no} (Total={sale.grand_total}) and restored stock.",
    )
    db.commit()
    return {"status": "returned", "invoice_no": sale.invoice_no}


# ==========================
# REPORTS, ANALYTICS & EXCEL EXPORT
# ==========================
@app.get("/api/reports/dashboard")
def get_dashboard_kpis(
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    settings = get_store_settings_row(db)
    completed_sales = db.query(Sale).filter(Sale.status == "completed").all()
    total_revenue = sum(float(s.grand_total) for s in completed_sales)
    total_cost = sum(float(s.total_cost) for s in completed_sales)
    total_expenses = sum(float(e.amount) for e in db.query(Expense).all())
    net_profit = total_revenue - total_cost - total_expenses

    customer_receivable = sum(float(c.credit_balance or 0.0) for c in db.query(Customer).all())
    supplier_payable = sum(float(s.payable_balance or 0.0) for s in db.query(Supplier).all())

    products = db.query(Product).filter(Product.is_active == True).all()
    low_stock_count = 0
    slow_moving_count = 0
    expiry_count = 0
    for p in products:
        flags = compute_product_flags(p, settings)
        if flags["is_low_stock"] or flags["is_out_of_stock"]:
            low_stock_count += 1
        if flags["is_slow_moving"]:
            slow_moving_count += 1
        if flags["expiry_status"] in ("expired", "near_expiry"):
            expiry_count += 1

    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_sales = [s for s in completed_sales if s.created_at and s.created_at >= today_start]
    today_revenue = sum(float(s.grand_total) for s in today_sales)
    today_profit = sum(float(s.grand_total) - float(s.total_cost) for s in today_sales)

    return {
        "total_revenue": round(total_revenue, 2),
        "total_cost": round(total_cost, 2),
        "total_expenses": round(total_expenses, 2),
        "net_profit": round(net_profit, 2),
        "customer_receivable": round(customer_receivable, 2),
        "supplier_payable": round(supplier_payable, 2),
        "low_stock_items": low_stock_count,
        "slow_moving_items": slow_moving_count,
        "expiring_or_expired_items": expiry_count,
        "today_invoices": len(today_sales),
        "today_revenue": round(today_revenue, 2),
        "today_profit": round(today_profit, 2),
    }


@app.get("/api/reports/product-sales")
def get_product_sales_report(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    brand: Optional[str] = Query(default=None),
    period: str = Query(default="all"),  # today / 7d / 30d / all / custom
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    now = datetime.utcnow()
    dt_start = None
    dt_end = None

    if period == "today":
        dt_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "7d":
        dt_start = now - timedelta(days=7)
    elif period == "30d":
        dt_start = now - timedelta(days=30)
    elif period == "custom":
        if start_date:
            d1 = parse_iso_date(start_date)
            dt_start = datetime(d1.year, d1.month, d1.day, 0, 0, 0)
        if end_date:
            d2 = parse_iso_date(end_date)
            dt_end = datetime(d2.year, d2.month, d2.day, 23, 59, 59)

    q = (
        db.query(SaleItem, Sale, Product)
        .join(Sale, SaleItem.sale_id == Sale.id)
        .outerjoin(Product, SaleItem.product_id == Product.id)
        .filter(Sale.status == "completed")
    )
    if dt_start:
        q = q.filter(Sale.created_at >= dt_start)
    if dt_end:
        q = q.filter(Sale.created_at <= dt_end)

    term = (search or "").strip().lower()
    cat_f = (category or "").strip().lower()
    brand_f = (brand or "").strip().lower()

    agg = {}
    for item, sale, prod in q.all():
        p_cat = (prod.category if prod else "") or ""
        p_brand = (prod.brand_or_manufacturer if prod else "") or ""
        if cat_f and cat_f != "all" and p_cat.lower() != cat_f:
            continue
        if brand_f and brand_f != "all" and p_brand.lower() != brand_f:
            continue
        if term:
            hay = f"{item.product_name} {item.potency or ''} {item.barcode or ''} {p_cat} {p_brand}".lower()
            if term not in hay:
                continue

        key = item.product_id
        if key not in agg:
            agg[key] = {
                "product_id": item.product_id,
                "product_name": item.product_name,
                "potency": item.potency or (prod.potency if prod else ""),
                "category": p_cat,
                "brand": p_brand,
                "unit": item.unit_label,
                "qty_sold": 0.0,
                "total_sales": 0.0,
                "total_cost": 0.0,
            }
        agg[key]["qty_sold"] += float(item.qty)
        agg[key]["total_sales"] += float(item.line_total)
        agg[key]["total_cost"] += float(item.cost_price) * float(item.qty)

    rows = []
    tot_qty = 0.0
    tot_sales = 0.0
    tot_cost = 0.0
    for r in agg.values():
        profit = r["total_sales"] - r["total_cost"]
        margin = (profit / r["total_sales"] * 100.0) if r["total_sales"] > 0 else 0.0
        rows.append({
            **r,
            "qty_sold": round(r["qty_sold"], 4),
            "total_sales": round(r["total_sales"], 2),
            "total_cost": round(r["total_cost"], 2),
            "net_profit": round(profit, 2),
            "margin_pct": round(margin, 1),
        })
        tot_qty += r["qty_sold"]
        tot_sales += r["total_sales"]
        tot_cost += r["total_cost"]

    rows.sort(key=lambda x: x["total_sales"], reverse=True)
    return {
        "totals": {
            "qty_sold": round(tot_qty, 4),
            "total_sales": round(tot_sales, 2),
            "total_cost": round(tot_cost, 2),
            "net_profit": round(tot_sales - tot_cost, 2),
        },
        "rows": rows,
    }


@app.get("/api/reports/slow-moving")
def get_slow_moving_report(
    min_days: Optional[int] = Query(default=None),
    never_sold_only: bool = Query(default=False),
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    settings = get_store_settings_row(db)
    now = datetime.utcnow()
    products = db.query(Product).filter(Product.is_active == True, Product.stock_qty > 0).all()

    rows = []
    total_tied_value = 0.0
    for p in products:
        threshold = (
            int(min_days)
            if min_days is not None
            else int(p.slow_stock_days_override if p.slow_stock_days_override is not None else settings.slow_stock_days)
        )
        if never_sold_only:
            if p.last_sold_at is not None:
                continue
            days_since = None
        else:
            if p.last_sold_at is None:
                days_since = None
            else:
                days_since = (now - p.last_sold_at).days
                if days_since < threshold:
                    continue

        tied_value = round(float(p.stock_qty) * float(p.cost_price), 2)
        total_tied_value += tied_value
        rows.append({
            "product_id": p.id,
            "sku": p.sku,
            "name": p.name,
            "potency": p.potency,
            "category": p.category,
            "rack_location": p.rack_location or "",
            "stock_qty": round(float(p.stock_qty), 4),
            "unit": p.unit,
            "days_since_last_sale": days_since,
            "tied_up_value": tied_value,
            "expiry_date": p.expiry_date.isoformat() if p.expiry_date else None,
        })

    rows.sort(key=lambda x: (x["days_since_last_sale"] is not None, -(x["days_since_last_sale"] or 99999)))
    return {
        "total_items": len(rows),
        "total_tied_up_value": round(total_tied_value, 2),
        "rows": rows,
    }


@app.get("/api/reports/expiry")
def get_expiry_report(
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    settings = get_store_settings_row(db)
    today = date.today()
    products = db.query(Product).filter(Product.is_active == True, Product.expiry_date.isnot(None)).all()

    rows = []
    for p in products:
        days_left = (p.expiry_date - today).days
        if days_left <= int(settings.near_expiry_days or 60):
            urgency = "Expired" if days_left < 0 else ("Critical (<=15d)" if days_left <= 15 else "Near Expiry")
            rows.append({
                "product_id": p.id,
                "sku": p.sku,
                "name": p.name,
                "potency": p.potency,
                "batch_no": p.batch_no or "",
                "rack_location": p.rack_location or "",
                "stock_qty": round(float(p.stock_qty), 4),
                "unit": p.unit,
                "expiry_date": p.expiry_date.isoformat(),
                "days_left": days_left,
                "urgency": urgency,
                "stock_value": round(float(p.stock_qty) * float(p.cost_price), 2),
            })
    rows.sort(key=lambda x: x["days_left"])
    return rows


@app.get("/api/export/excel")
def export_excel(
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    settings = get_store_settings_row(db)
    wb = Workbook()

    header_fill = PatternFill("solid", fgColor="0F172A")
    title_fill = PatternFill("solid", fgColor="10B981")
    header_font = Font(bold=True, color="FFFFFF", size=10)
    title_font = Font(bold=True, color="FFFFFF", size=12)
    thin_border = Border(
        left=Side(style="thin", color="CBD5E1"),
        right=Side(style="thin", color="CBD5E1"),
        top=Side(style="thin", color="CBD5E1"),
        bottom=Side(style="thin", color="CBD5E1"),
    )

    def style_sheet(ws, title_text: str, headers: List[str], rows_data: List[list]):
        ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=max(1, len(headers)))
        tcell = ws.cell(row=1, column=1, value=f"{settings.store_name} — {title_text} (Nexora POS)")
        tcell.fill = title_fill
        tcell.font = title_font
        tcell.alignment = Alignment(horizontal="left", vertical="center")
        ws.row_dimensions[1].height = 24

        for c_idx, h in enumerate(headers, start=1):
            cell = ws.cell(row=2, column=c_idx, value=h)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center", vertical="center")
            cell.border = thin_border
        ws.row_dimensions[2].height = 20

        for r_idx, row_vals in enumerate(rows_data, start=3):
            for c_idx, val in enumerate(row_vals, start=1):
                cell = ws.cell(row=r_idx, column=c_idx, value=val)
                cell.border = thin_border

        for c_idx in range(1, len(headers) + 1):
            col_letter = get_column_letter(c_idx)
            max_len = max(
                len(str(headers[c_idx - 1])),
                *(len(str(r[c_idx - 1])) for r in rows_data if c_idx - 1 < len(r)),
                10,
            )
            ws.column_dimensions[col_letter].width = min(max_len + 4, 42)

    # Sheet 1: Summary
    ws_sum = wb.active
    ws_sum.title = "Summary"
    kpis = get_dashboard_kpis(current_user=current_user, db=db)
    summary_rows = [
        ["Store / Clinic Name", settings.store_name],
        ["License No.", settings.license_no],
        ["Generated At (UTC)", datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")],
        ["Currency", settings.currency_symbol],
        ["Total Revenue", kpis["total_revenue"]],
        ["Total Cost of Goods", kpis["total_cost"]],
        ["Total Operating Expenses", kpis["total_expenses"]],
        ["Net Profit", kpis["net_profit"]],
        ["Customer Credit Receivable", kpis["customer_receivable"]],
        ["Supplier Payable Balance", kpis["supplier_payable"]],
        ["Low / Out of Stock Items", kpis["low_stock_items"]],
        ["Slow-Moving Stock Items", kpis["slow_moving_items"]],
        ["Expiring / Expired Items", kpis["expiring_or_expired_items"]],
    ]
    style_sheet(ws_sum, "Executive Summary", ["Metric", "Value"], summary_rows)

    # Sheet 2: Sales
    ws_sales = wb.create_sheet("Sales")
    cust_map = {c.id: c.name for c in db.query(Customer).all()}
    sales_rows = []
    for s in db.query(Sale).order_by(Sale.id.desc()).all():
        sales_rows.append([
            s.invoice_no,
            s.created_at.strftime("%Y-%m-%d %H:%M") if s.created_at else "",
            s.cashier_name,
            cust_map.get(s.customer_id, "Walk-in Patient"),
            s.payment_method,
            round(float(s.subtotal), 2),
            round(float(s.dispensing_consultation_fee), 2),
            round(float(s.discount), 2),
            round(float(s.tax_total), 2),
            round(float(s.grand_total), 2),
            round(float(s.total_cost), 2),
            s.status,
        ])
    style_sheet(
        ws_sales,
        "Sales Invoices",
        ["Invoice No", "Date", "Cashier", "Customer", "Payment", "Subtotal", "Dispensing Fee", "Discount", "Tax", "Grand Total", "Cost", "Status"],
        sales_rows,
    )

    # Sheet 3: Homeopathic_Inventory
    ws_inv = wb.create_sheet("Homeopathic_Inventory")
    inv_rows = []
    for p in db.query(Product).filter(Product.is_active == True).order_by(Product.name.asc()).all():
        inv_rows.append([
            p.sku,
            p.barcode,
            p.name,
            p.latin_or_botanical_name or "",
            p.potency,
            p.category,
            p.brand_or_manufacturer or "",
            p.rack_location or "",
            p.batch_no or "",
            p.expiry_date.isoformat() if p.expiry_date else "",
            round(float(p.stock_qty), 4),
            p.unit,
            round(float(p.cost_price), 2),
            round(float(p.sale_price), 2),
            round(float(p.stock_qty) * float(p.cost_price), 2),
        ])
    style_sheet(
        ws_inv,
        "Homeopathic Inventory",
        ["SKU", "Barcode", "Remedy Name", "Botanical Name", "Potency", "Category", "Brand", "Rack", "Batch", "Expiry", "Stock Qty", "Unit", "Cost Price", "Sale Price", "Stock Value"],
        inv_rows,
    )

    # Sheet 4: Slow_Moving_Stock
    ws_slow = wb.create_sheet("Slow_Moving_Stock")
    slow_data = get_slow_moving_report(min_days=None, never_sold_only=False, current_user=current_user, db=db)
    slow_rows = [
        [
            r["sku"],
            r["name"],
            r["potency"],
            r["category"],
            r["rack_location"],
            r["stock_qty"],
            r["unit"],
            r["days_since_last_sale"] if r["days_since_last_sale"] is not None else "Never Sold",
            r["tied_up_value"],
            r["expiry_date"] or "",
        ]
        for r in slow_data["rows"]
    ]
    style_sheet(
        ws_slow,
        "Slow-Moving & Dead Stock Alerts",
        ["SKU", "Remedy Name", "Potency", "Category", "Rack", "Stock Qty", "Unit", "Days Since Sale", "Tied-Up Value", "Expiry Date"],
        slow_rows,
    )

    # Sheet 5: Expiry_Alerts
    ws_exp = wb.create_sheet("Expiry_Alerts")
    exp_data = get_expiry_report(current_user=current_user, db=db)
    exp_rows = [
        [
            r["sku"],
            r["name"],
            r["potency"],
            r["batch_no"],
            r["rack_location"],
            r["stock_qty"],
            r["unit"],
            r["expiry_date"],
            r["days_left"],
            r["urgency"],
            r["stock_value"],
        ]
        for r in exp_data
    ]
    style_sheet(
        ws_exp,
        "Expiry & Near-Expiry Alerts",
        ["SKU", "Remedy Name", "Potency", "Batch No", "Rack", "Stock Qty", "Unit", "Expiry Date", "Days Left", "Urgency", "Stock Value"],
        exp_rows,
    )

    # Sheet 6: Customer_Ledger
    ws_cust = wb.create_sheet("Customer_Ledger")
    cust_rows = [
        [c.name, c.customer_type, c.phone or "", c.address or "", round(float(c.credit_limit), 2), round(float(c.credit_balance), 2)]
        for c in db.query(Customer).order_by(Customer.credit_balance.desc()).all()
    ]
    style_sheet(
        ws_cust,
        "Patients & Clinics Credit Ledger",
        ["Name", "Type", "Phone", "Address", "Credit Limit", "Credit Balance"],
        cust_rows,
    )

    # Sheet 7: Supplier_Payable
    ws_sup = wb.create_sheet("Supplier_Payable")
    sup_rows = [
        [s.name, s.company or "", s.phone or "", s.specialty or "", round(float(s.payable_balance), 2)]
        for s in db.query(Supplier).order_by(Supplier.payable_balance.desc()).all()
    ]
    style_sheet(
        ws_sup,
        "Suppliers & Payable Balances",
        ["Supplier Name", "Company", "Phone", "Specialty", "Payable Balance"],
        sup_rows,
    )

    log_audit(db, current_user.username, "EXPORT_EXCEL", "Exported 7-sheet Excel report.")
    db.commit()

    stream = io.BytesIO()
    wb.save(stream)
    stream.seek(0)
    filename = f"NexoraPOS_Report_{datetime.utcnow().strftime('%Y%m%d_%H%M')}.xlsx"
    return StreamingResponse(
        stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# ==========================
# EXPENSES & AUDIT LOGS
# ==========================
@app.get("/api/expenses")
def list_expenses(
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    rows = db.query(Expense).order_by(Expense.id.desc()).limit(200).all()
    return [
        {
            "id": e.id,
            "category": e.category,
            "amount": round(float(e.amount), 2),
            "note": e.note or "",
            "created_at": e.created_at.isoformat() if e.created_at else None,
        }
        for e in rows
    ]


@app.post("/api/expenses", status_code=201)
def create_expense(
    payload: ExpenseCreate,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    e = Expense(category=payload.category.strip(), amount=float(payload.amount), note=payload.note.strip())
    db.add(e)
    log_audit(db, current_user.username, "ADD_EXPENSE", f"Expense {e.category}: {e.amount} ({e.note}).")
    db.commit()
    db.refresh(e)
    return {"id": e.id, "category": e.category, "amount": e.amount}


@app.delete("/api/expenses/{expense_id}")
def delete_expense(
    expense_id: int,
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    e = db.query(Expense).filter(Expense.id == expense_id).first()
    if not e:
        raise HTTPException(status_code=404, detail="Expense not found.")
    db.delete(e)
    log_audit(db, current_user.username, "DELETE_EXPENSE", f"Deleted expense ID={expense_id}.")
    db.commit()
    return {"status": "deleted"}


@app.get("/api/audit-logs")
def list_audit_logs(
    limit: int = Query(default=150, le=500),
    current_user: User = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    logs = db.query(AuditLog).order_by(AuditLog.id.desc()).limit(limit).all()
    return [
        {
            "id": l.id,
            "actor": l.actor,
            "action": l.action,
            "details": l.details or "",
            "created_at": l.created_at.isoformat() if l.created_at else None,
        }
        for l in logs
    ]


# ==========================
# STAFF MANAGEMENT (ADMIN ONLY)
# ==========================
@app.get("/api/users")
def list_users(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    br_map = {b.id: b.name for b in db.query(Branch).all()}
    users = db.query(User).order_by(User.id.asc()).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "full_name": u.full_name,
            "role": u.role,
            "branch_id": u.branch_id,
            "branch_name": br_map.get(u.branch_id, "Unassigned"),
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@app.post("/api/users", status_code=201)
def create_user(
    payload: UserCreate,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if payload.role not in ("admin", "manager", "cashier"):
        raise HTTPException(status_code=400, detail="Role must be admin, manager, or cashier.")
    if db.query(User).filter(User.username == payload.username.strip()).first():
        raise HTTPException(status_code=400, detail="Username already exists.")

    u = User(
        username=payload.username.strip(),
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        branch_id=payload.branch_id,
        is_active=True,
    )
    db.add(u)
    log_audit(db, current_user.username, "CREATE_USER", f"Created staff '{u.username}' ({u.role}).")
    db.commit()
    db.refresh(u)
    return {"id": u.id, "username": u.username, "role": u.role}


@app.patch("/api/users/{user_id}/toggle")
def toggle_user_status(
    user_id: int,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot disable your own active admin account.")
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found.")
    u.is_active = not u.is_active
    status_label = "enabled" if u.is_active else "disabled"
    log_audit(db, current_user.username, "TOGGLE_USER", f"Set staff '{u.username}' status to {status_label}.")
    db.commit()
    return {"id": u.id, "is_active": u.is_active}


# ==========================
# HEALTH & CLOUD/SERVER AUTO-SYNC (MOBILE APK RECOVERY)
# ==========================
import json as _json
from fastapi import Body as _Body

SYNC_FILE = Path.cwd() / "nexora_cloud_backup.json"


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": "Nexora POS — Homeopathic Pharmacy & Clinic Edition v2.6",
        "sync_ready": True,
        "has_backup": SYNC_FILE.exists(),
    }


import re as _re

HISTORY_DIR = Path.cwd() / "nexora_daily_backups"
_DATE_KEY_RE = _re.compile(r"^[0-9]{4}-[0-9]{2}-[0-9]{2}(?:_[a-zA-Z0-9_-]{1,24})?$")


def _prune_old_history(max_days: int = 30) -> None:
    if not HISTORY_DIR.exists():
        return
    files = sorted(HISTORY_DIR.glob("*.json"), key=lambda p: p.name, reverse=True)
    # Keep up to max_days regular daily files + up to 5 safety checkpoints
    daily = [f for f in files if "_" not in f.stem]
    safety = [f for f in files if "_" in f.stem]
    for old_file in daily[max_days:] + safety[5:]:
        try:
            old_file.unlink()
        except Exception:
            pass


def _write_history_snapshot(date_key: str, payload: dict) -> Path:
    HISTORY_DIR.mkdir(parents=True, exist_ok=True)
    target = HISTORY_DIR / f"{date_key}.json"
    target.write_text(_json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    _prune_old_history(30)
    return target


@app.post("/api/sync/snapshot")
def save_sync_snapshot(payload: dict = _Body(...)):
    now_iso = datetime.utcnow().isoformat() + "Z"
    payload["_server_synced_at"] = now_iso
    SYNC_FILE.write_text(_json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    # Automatically keep a dated daily snapshot (last 30 days)
    today_key = date.today().isoformat()
    try:
        _write_history_snapshot(today_key, payload)
    except Exception:
        pass
    return {
        "status": "synced",
        "synced_at": now_iso,
        "history_date": today_key,
        "products": len(payload.get("products", [])),
        "sales": len(payload.get("sales", [])),
    }


@app.get("/api/sync/snapshot")
def get_sync_snapshot():
    if not SYNC_FILE.exists():
        raise HTTPException(status_code=404, detail="No cloud backup snapshot found on this server yet.")
    data = _json.loads(SYNC_FILE.read_text(encoding="utf-8"))
    return data


@app.get("/api/sync/history")
def list_sync_history():
    if not HISTORY_DIR.exists():
        return {"dates": []}
    entries = []
    for f in sorted(HISTORY_DIR.glob("*.json"), key=lambda p: p.name, reverse=True):
        key = f.stem
        if not _DATE_KEY_RE.match(key):
            continue
        meta = {"date": key, "source": "PC", "products": 0, "sales": 0, "saved_at": ""}
        try:
            d = _json.loads(f.read_text(encoding="utf-8"))
            meta["products"] = len(d.get("products", []))
            meta["sales"] = len(d.get("sales", []))
            meta["saved_at"] = d.get("_server_synced_at") or d.get("_local_updated_at") or ""
        except Exception:
            pass
        entries.append(meta)
    return {"dates": entries}


@app.get("/api/sync/history/{date_key}")
def get_sync_history_by_date(date_key: str):
    if not _DATE_KEY_RE.match(date_key):
        raise HTTPException(status_code=400, detail="Invalid date key format. Use YYYY-MM-DD.")
    target = HISTORY_DIR / f"{date_key}.json"
    if not target.exists():
        raise HTTPException(status_code=404, detail=f"No backup found for date {date_key}.")
    return _json.loads(target.read_text(encoding="utf-8"))


@app.post("/api/sync/history/{date_key}")
def save_sync_history_checkpoint(date_key: str, payload: dict = _Body(...)):
    if not _DATE_KEY_RE.match(date_key):
        raise HTTPException(status_code=400, detail="Invalid date key format. Use YYYY-MM-DD.")
    payload["_server_synced_at"] = datetime.utcnow().isoformat() + "Z"
    _write_history_snapshot(date_key, payload)
    return {"status": "saved", "date": date_key, "synced_at": payload["_server_synced_at"]}


@app.delete("/api/sync/history/{date_key}")
def delete_sync_history_by_date(date_key: str):
    if not _DATE_KEY_RE.match(date_key):
        raise HTTPException(status_code=400, detail="Invalid date key format. Use YYYY-MM-DD.")
    target = HISTORY_DIR / f"{date_key}.json"
    if not target.exists():
        raise HTTPException(status_code=404, detail=f"No backup found for date {date_key}.")
    target.unlink()
    return {"status": "deleted", "date": date_key}
