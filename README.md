# Nexora POS — Homeopathic Pharmacy & Clinic Edition v2.6

Complete Homeopathic Pharmacy, Store & Clinic Management System with **Windows `.exe`** and **Mobile-Optimized Android `.apk`** GitHub Actions build pipelines.

## Key Features Included
- **Custom App Icon**: Applied to Windows `.exe`, browser favicon/header, and all 5 Android launcher densities (`mdpi` to `xxxhdpi`).
- **Mobile-First Android APK UI**: Thumb-friendly fixed bottom navigation bar (`POS`, `Stock`, `Master`, `History`, `Menu`), floating sticky `View Bill` bar with slide-up Cart Drawer, 2-column mobile product cards, and 44px touch targets.
- **Fast POS Billing**: Search + 4 dropdown filters (`All Companies`, `All Categories`, `All Potencies`, `All Packings`), per-medicine attached **Discount (%)** auto-applied on billing, automatic stock deduction, 80mm receipt (Shop Name, Client Name, Client Phone, Date & Time), **Receipt History**, and 1-click **WhatsApp** receipt sharing.
- **Master Setup & Stock Variants**: Manage Companies, Medicines & Categories, Potencies, and Packings; live `AUTO-GENERATED UNIQUE SKU` on Add/Edit Stock Variant popup; Excel/CSV bulk stock upload & sample template download.
- **Lost Mobile Recovery & Cloud Auto-Sync**: Works 100% offline on mobile AND syncs automatically to your PC/Cloud Server (`/api/sync/snapshot`) or via 1-click `.json` Backup & Restore.

## How to Build Windows `.exe` & Android `.apk` via GitHub Actions
1. Create a new GitHub repository and upload all files from this ZIP (make sure the `.github/workflows/` folder is included).
2. Open the **Actions** tab in your GitHub repository.
3. Both workflows run automatically on every push to `main` (or click **Run workflow** manually):
   - **Build Windows EXE (Nexora POS v2.6)** -> downloads `NexoraPOS_Homeopathic_Edition_v2.6.exe`
   - **Build Android APK (Nexora POS v2.6 Mobile)** -> downloads `NexoraPOS_Homeopathic_Edition_v2.6.apk`
4. Install the `.apk` directly on any Android phone, and double-click the `.exe` on Windows PC!

## Default Accounts
- **Admin**: `admin` / `admin123`
- **Manager**: `manager` / `mgr123`
- **Cashier**: `cashier` / `cash123`
