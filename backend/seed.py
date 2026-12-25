from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session

from .auth import hash_password
from .models import (
    Branch,
    BranchStock,
    Customer,
    PrescriptionItem,
    PrescriptionTemplate,
    Product,
    StoreSetting,
    Supplier,
    User,
)


def seed_initial_data(db: Session) -> None:
    # 1. Store Settings
    settings = db.query(StoreSetting).first()
    if not settings:
        settings = StoreSetting(
            store_name="My Homeopathic Pharmacy & Clinic",
            tagline="Authentic Homeopathic Remedies & Clinical Care",
            address="Main Boulevard, Medical Plaza",
            phone="+92 300 0000000",
            email="info@myhomeoclinic.com",
            license_no="HMP-LIC-2026-001",
            currency_symbol="Rs.",
            default_tax_rate=0.0,
            receipt_footer="Thank you for visiting! Keep remedies away from strong odors & direct sunlight.",
            low_stock_default=10.0,
            near_expiry_days=60,
            slow_stock_days=45,
        )
        db.add(settings)
        db.flush()

    # 2. Branches
    if db.query(Branch).count() == 0:
        main_branch = Branch(
            name="Main Homeopathic Pharmacy & Clinic",
            address="Main Boulevard, Medical Plaza",
            phone="+92 300 0000000",
            tax_number="NTN-HMP-001",
        )
        warehouse_branch = Branch(
            name="Central Medicine Warehouse",
            address="Block C, Wholesale Pharma Market",
            phone="+92 300 1112233",
            tax_number="NTN-HMP-002",
        )
        db.add_all([main_branch, warehouse_branch])
        db.flush()
    else:
        main_branch = db.query(Branch).order_by(Branch.id.asc()).first()
        warehouse_branch = db.query(Branch).order_by(Branch.id.asc()).offset(1).first()

    # 3. Users
    if db.query(User).count() == 0:
        users = [
            User(
                username="admin",
                full_name="Clinic Administrator",
                password_hash=hash_password("admin123"),
                role="admin",
                branch_id=main_branch.id if main_branch else None,
                is_active=True,
            ),
            User(
                username="manager",
                full_name="Pharmacy Manager",
                password_hash=hash_password("mgr123"),
                role="manager",
                branch_id=main_branch.id if main_branch else None,
                is_active=True,
            ),
            User(
                username="cashier",
                full_name="Counter Cashier",
                password_hash=hash_password("cash123"),
                role="cashier",
                branch_id=main_branch.id if main_branch else None,
                is_active=True,
            ),
        ]
        db.add_all(users)
        db.flush()

    # 4. Products (8 realistic Homeopathic products) & Branch Stocks
    today = date.today()
    now = datetime.utcnow()
    if db.query(Product).count() == 0:
        seed_products = [
            {
                "sku": "HMP-ARN-200",
                "barcode": "890100100001",
                "name": "Arnica Montana 200C (30ml)",
                "latin_or_botanical_name": "Arnica montana",
                "alias_names": "Arnica, Injury Remedy, Trauma Drops",
                "potency": "200C",
                "category": "Dilutions & Potencies",
                "item_type": "sealed_bottle",
                "unit": "bottle",
                "pack_size": "30ml",
                "rack_location": "D-01",
                "brand_or_manufacturer": "Dr. Willmar Schwabe",
                "batch_no": "SCH-2601",
                "expiry_date": today + timedelta(days=540),
                "cost_price": 260.0,
                "sale_price": 380.0,
                "tax_rate": 0.0,
                "main_qty": 24.0,
                "wh_qty": 36.0,
                "low_stock_alert": 8.0,
                "last_sold_at": now - timedelta(days=2),
            },
            {
                "sku": "HMP-BER-Q",
                "barcode": "890100100002",
                "name": "Berberis Vulgaris Q (Mother Tincture, 30ml)",
                "latin_or_botanical_name": "Berberis vulgaris",
                "alias_names": "Berberis, Kidney Stone Q, Mother Tincture",
                "potency": "Q",
                "category": "Mother Tinctures (Q)",
                "item_type": "liquid_dilution",
                "unit": "ml",
                "pack_size": "30ml",
                "rack_location": "Q-02",
                "brand_or_manufacturer": "Dr. Willmar Schwabe",
                "batch_no": "SCH-Q412",
                "expiry_date": today + timedelta(days=420),
                "cost_price": 12.0,
                "sale_price": 20.0,
                "tax_rate": 0.0,
                "main_qty": 450.0,
                "wh_qty": 600.0,
                "low_stock_alert": 120.0,
                "last_sold_at": now - timedelta(days=4),
            },
            {
                "sku": "HMP-REC-R89",
                "barcode": "890100100003",
                "name": "Dr. Reckeweg R-89 (Hair Care Drops, 30ml)",
                "latin_or_botanical_name": "Lipocol / Hair Care Combination",
                "alias_names": "R89, R-89, Hair Fall Drops, Reckeweg Hair",
                "potency": "Combo",
                "category": "Patent & Combination Drops",
                "item_type": "sealed_bottle",
                "unit": "bottle",
                "pack_size": "30ml",
                "rack_location": "P-01",
                "brand_or_manufacturer": "Dr. Reckeweg",
                "batch_no": "REC-8904",
                "expiry_date": today + timedelta(days=45),  # Near-expiry alert demo
                "cost_price": 780.0,
                "sale_price": 1050.0,
                "tax_rate": 0.0,
                "main_qty": 6.0,  # Low-stock alert demo
                "wh_qty": 12.0,
                "low_stock_alert": 8.0,
                "last_sold_at": now - timedelta(days=5),
            },
            {
                "sku": "HMP-KPH-6X",
                "barcode": "890100100004",
                "name": "Kali Phosphoricum 6X (Biochemic Tablets, 25g)",
                "latin_or_botanical_name": "Kalium phosphoricum",
                "alias_names": "Kali Phos, Nerve Tonic, Biochemic 6X",
                "potency": "6X",
                "category": "Biochemic Tissue Salts",
                "item_type": "sealed_bottle",
                "unit": "bottle",
                "pack_size": "25g",
                "rack_location": "B-03",
                "brand_or_manufacturer": "Masood Homeopathic",
                "batch_no": "MSD-6X19",
                "expiry_date": today + timedelta(days=610),
                "cost_price": 150.0,
                "sale_price": 240.0,
                "tax_rate": 0.0,
                "main_qty": 30.0,
                "wh_qty": 50.0,
                "low_stock_alert": 10.0,
                "last_sold_at": now - timedelta(days=1),
            },
            {
                "sku": "HMP-NUX-30",
                "barcode": "890100100005",
                "name": "Nux Vomica 30C (30ml)",
                "latin_or_botanical_name": "Strychnos nux-vomica",
                "alias_names": "Nux Vom, Gastric, Acidity, Constipation",
                "potency": "30C",
                "category": "Dilutions & Potencies",
                "item_type": "sealed_bottle",
                "unit": "bottle",
                "pack_size": "30ml",
                "rack_location": "D-04",
                "brand_or_manufacturer": "Kent Pharma",
                "batch_no": "KNT-3022",
                "expiry_date": today + timedelta(days=480),
                "cost_price": 140.0,
                "sale_price": 220.0,
                "tax_rate": 0.0,
                "main_qty": 28.0,
                "wh_qty": 40.0,
                "low_stock_alert": 10.0,
                "last_sold_at": now - timedelta(days=3),
            },
            {
                "sku": "HMP-CAL-OINT",
                "barcode": "890100100006",
                "name": "Calendula Officinalis Ointment (25g)",
                "latin_or_botanical_name": "Calendula officinalis",
                "alias_names": "Calendula Cream, Antiseptic Ointment, Healing Cream",
                "potency": "Q",
                "category": "Ointments & Creams",
                "item_type": "sealed_bottle",
                "unit": "tube",
                "pack_size": "25g",
                "rack_location": "O-02",
                "brand_or_manufacturer": "Dr. Willmar Schwabe",
                "batch_no": "SCH-O211",
                "expiry_date": today + timedelta(days=365),
                "cost_price": 195.0,
                "sale_price": 290.0,
                "tax_rate": 0.0,
                "main_qty": 18.0,
                "wh_qty": 25.0,
                "low_stock_alert": 8.0,
                "last_sold_at": now - timedelta(days=62),  # Slow-moving demo
            },
            {
                "sku": "HMP-ALF-SYR",
                "barcode": "890100100007",
                "name": "Alfalfa Tonic (120ml Syrup)",
                "latin_or_botanical_name": "Medicago sativa Compound",
                "alias_names": "Alfalfa, Appetite Tonic, General Vitality Syrup",
                "potency": "Combo",
                "category": "Syrups & Tonics",
                "item_type": "sealed_bottle",
                "unit": "bottle",
                "pack_size": "120ml",
                "rack_location": "S-01",
                "brand_or_manufacturer": "Masood Homeopathic",
                "batch_no": "MSD-ALF7",
                "expiry_date": today + timedelta(days=300),
                "cost_price": 280.0,
                "sale_price": 420.0,
                "tax_rate": 0.0,
                "main_qty": 15.0,
                "wh_qty": 20.0,
                "low_stock_alert": 6.0,
                "last_sold_at": None,  # Never sold / slow-moving demo
            },
            {
                "sku": "HMP-GLB-30",
                "barcode": "890100100008",
                "name": "Blank Cane Sugar Globules No. 30 (Bulk)",
                "latin_or_botanical_name": "Saccharum officinarum",
                "alias_names": "Globules, Pills, Sugar Pills, No 30 Pills",
                "potency": "N/A",
                "category": "Globules & Pills",
                "item_type": "loose_globules",
                "unit": "g",
                "pack_size": "Bulk (per g)",
                "rack_location": "G-01",
                "brand_or_manufacturer": "Bulk Dispenser",
                "batch_no": "BLK-G301",
                "expiry_date": today + timedelta(days=730),
                "cost_price": 1.5,
                "sale_price": 3.5,
                "tax_rate": 0.0,
                "main_qty": 1500.0,
                "wh_qty": 3000.0,
                "low_stock_alert": 250.0,
                "last_sold_at": now - timedelta(days=1),
            },
        ]

        created_products = {}
        for item in seed_products:
            main_qty = item.pop("main_qty")
            wh_qty = item.pop("wh_qty")
            prod = Product(stock_qty=main_qty + wh_qty, **item)
            db.add(prod)
            db.flush()
            created_products[prod.sku] = prod

            if main_branch:
                db.add(BranchStock(branch_id=main_branch.id, product_id=prod.id, stock_qty=main_qty))
            if warehouse_branch:
                db.add(BranchStock(branch_id=warehouse_branch.id, product_id=prod.id, stock_qty=wh_qty))

        db.flush()

        # 5. Prescription Templates (2 sample clinical formulas)
        if db.query(PrescriptionTemplate).count() == 0:
            t1 = PrescriptionTemplate(
                code="RX-FLU-01",
                name="Acute Cold & Flu Relief Kit",
                category="Acute_Remedy",
                default_dispensing_fee=150.0,
                dosage_instructions="Take 5 globules or 10 drops in lukewarm water every 4 hours. Avoid coffee and mint for 30 minutes.",
                is_active=True,
            )
            db.add(t1)
            db.flush()
            arnica = created_products["HMP-ARN-200"]
            kali = created_products["HMP-KPH-6X"]
            globules = created_products["HMP-GLB-30"]
            db.add_all([
                PrescriptionItem(
                    template_id=t1.id,
                    product_id=arnica.id,
                    product_name=arnica.name,
                    potency=arnica.potency,
                    qty_in_product_unit=1.0,
                    display_dose_label="1 Bottle (30ml)",
                ),
                PrescriptionItem(
                    template_id=t1.id,
                    product_id=kali.id,
                    product_name=kali.name,
                    potency=kali.potency,
                    qty_in_product_unit=1.0,
                    display_dose_label="4 Tablets TDS",
                ),
                PrescriptionItem(
                    template_id=t1.id,
                    product_id=globules.id,
                    product_name=globules.name,
                    potency=globules.potency,
                    qty_in_product_unit=20.0,
                    display_dose_label="20g Medicated Globules",
                ),
            ])

            t2 = PrescriptionTemplate(
                code="RX-GAS-02",
                name="Gastric & Acidity Support Combo",
                category="Mother_Tincture_Mix",
                default_dispensing_fee=100.0,
                dosage_instructions="15 drops of tincture in half cup water after meals; Nux Vomica 30C at bedtime.",
                is_active=True,
            )
            db.add(t2)
            db.flush()
            nux = created_products["HMP-NUX-30"]
            berb = created_products["HMP-BER-Q"]
            db.add_all([
                PrescriptionItem(
                    template_id=t2.id,
                    product_id=nux.id,
                    product_name=nux.name,
                    potency=nux.potency,
                    qty_in_product_unit=1.0,
                    display_dose_label="1 Bottle (30ml) HS",
                ),
                PrescriptionItem(
                    template_id=t2.id,
                    product_id=berb.id,
                    product_name=berb.name,
                    potency=berb.potency,
                    qty_in_product_unit=15.0,
                    display_dose_label="15ml Dispensed Dilution",
                ),
            ])

    # 6. Customers
    if db.query(Customer).count() == 0:
        db.add_all([
            Customer(
                name="Walk-in Patient",
                phone="",
                address="Counter Sale",
                customer_type="Walk-in",
                credit_limit=0.0,
                credit_balance=0.0,
            ),
            Customer(
                name="Muhammad Tariq (Regular Patient)",
                phone="+92 301 5554433",
                address="Model Town, Block B",
                customer_type="Regular_Patient",
                credit_limit=15000.0,
                credit_balance=1850.0,
            ),
            Customer(
                name="Homeopathic Clinic / Wholesale",
                phone="+92 321 7778899",
                address="Gulberg Medical Center",
                customer_type="Clinic_Wholesale",
                credit_limit=100000.0,
                credit_balance=12500.0,
            ),
        ])

    # 7. Suppliers
    if db.query(Supplier).count() == 0:
        db.add_all([
            Supplier(
                name="Schwabe & Reckeweg Authorized Distributor",
                company="German Homeo Imports Pvt Ltd",
                phone="+92 300 8889900",
                specialty="German Dilutions, Mother Tinctures & R-Series Drops",
                payable_balance=24000.0,
            ),
            Supplier(
                name="Masood & Kent Homeopathic Wholesale",
                company="National Homeo Distributors",
                phone="+92 333 4445566",
                specialty="Biochemic Tissue Salts, Syrups, Globules & Vials",
                payable_balance=9500.0,
            ),
        ])

    db.commit()
