@echo off
title Nexora POS - Homeopathic Pharmacy & Clinic Edition v2.6
echo Starting Nexora POS Server...
if not exist ".venv" (
    echo Creating Python virtual environment...
    python -m venv .venv
)
call .venv\Scripts\activate.bat
pip install -q -r requirements.txt
python desktop_launcher.py
pause
