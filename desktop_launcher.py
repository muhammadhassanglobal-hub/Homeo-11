import ctypes
import logging
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
import traceback
import urllib.request
import webbrowser
from pathlib import Path
import uvicorn

# ---------------------------------------------------------------------------
# 1. Safe logging & working directory (always writable in %LOCALAPPDATA%)
# ---------------------------------------------------------------------------
def _get_data_dir() -> Path:
    base = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "NexoraPOS"
    base.mkdir(parents=True, exist_ok=True)
    return base


DATA_DIR = _get_data_dir()
LOG_FILE = DATA_DIR / "launcher.log"

logging.basicConfig(
    filename=str(LOG_FILE),
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)

# Prevent uvicorn crash when running with PyInstaller --noconsole (stdout/stderr are None)
if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

# Ensure bundled root is importable under PyInstaller (--onedir or --onefile)
if getattr(sys, "frozen", False):
    os.chdir(str(DATA_DIR))
    meipass = getattr(sys, "_MEIPASS", None)
    if meipass and meipass not in sys.path:
        sys.path.insert(0, meipass)


def _show_error_box(title: str, message: str) -> None:
    if sys.platform == "win32":
        try:
            ctypes.windll.user32.MessageBoxW(0, message, title, 0x10)
        except Exception:
            pass


try:
    from backend.database import engine as db_engine  # noqa: E402
    from backend.main import app  # noqa: E402
except Exception as exc:
    logging.error("Failed to import backend:\n%s", traceback.format_exc())
    _show_error_box(
        "Nexora Homeopathic POS — Startup Error",
        f"Application could not start:\n\n{exc}\n\nDetails saved to:\n{LOG_FILE}",
    )
    sys.exit(1)

_SERVER_REF = None
_SHUTDOWN_LOCK = threading.Lock()
_SHUTDOWN_STARTED = False


def _get_resource_path(*parts: str) -> Path:
    if getattr(sys, "frozen", False):
        meipass = getattr(sys, "_MEIPASS", None)
        if meipass:
            p = Path(meipass).joinpath(*parts)
            if p.exists():
                return p
        return Path(sys.executable).resolve().parent.joinpath(*parts)
    return Path(__file__).resolve().parent.joinpath(*parts)


def _get_app_icon_path() -> str | None:
    candidates = [
        _get_resource_path("assets", "app-icon.ico"),
        _get_resource_path("frontend", "favicon.ico"),
        Path(sys.executable).resolve().parent / "app-icon.ico",
    ]
    for path in candidates:
        if path.exists():
            return str(path)
    return None


def _get_browser_profile_dir() -> str:
    base = DATA_DIR / "BrowserProfile"
    base.mkdir(parents=True, exist_ok=True)
    return str(base)


def _is_port_open(port: int) -> bool:
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.35):
            return True
    except OSError:
        return False


def _is_nexora_healthy(port: int) -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=0.6) as resp:
            return resp.status == 200
    except Exception:
        return False


def _pick_free_port(preferred: int = 8000) -> int:
    for candidate in range(preferred, preferred + 50):
        if not _is_port_open(candidate):
            return candidate
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def _wait_for_server(port: int, timeout: float = 20.0) -> bool:
    """Wait until FastAPI is ready so favicon.ico and index.html load cleanly."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        if _is_nexora_healthy(port):
            return True
        time.sleep(0.15)
    return False


# ---------------------------------------------------------------------------
# 2. Win32 Window Helpers (Find, Focus, Apply Icon, Watch for Close)
# ---------------------------------------------------------------------------
def _find_nexora_windows(port: int | None = None) -> list[int]:
    """Return HWNDs of all visible top-level windows belonging to Nexora POS."""
    if sys.platform != "win32":
        return []
    matches: list[int] = []
    try:
        from ctypes import wintypes

        user32 = ctypes.windll.user32
        EnumWindowsProc = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
        port_token = f"127.0.0.1:{port}" if port else None

        def callback(hwnd, _lparam):
            if not user32.IsWindowVisible(hwnd):
                return True
            length = user32.GetWindowTextLengthW(hwnd)
            if length <= 0:
                return True
            buf = ctypes.create_unicode_buffer(length + 1)
            user32.GetWindowTextW(hwnd, buf, length + 1)
            title = buf.value
            if (
                "Nexora" in title
                or "Homeopathic" in title
                or (port_token and port_token in title)
            ):
                matches.append(hwnd)
            return True

        user32.EnumWindows(EnumWindowsProc(callback), 0)
    except Exception:
        pass
    return matches


def _focus_window(hwnd: int) -> None:
    if sys.platform != "win32":
        return
    try:
        user32 = ctypes.windll.user32
        SW_RESTORE = 9
        if user32.IsIconic(hwnd):
            user32.ShowWindow(hwnd, SW_RESTORE)
        else:
            user32.ShowWindow(hwnd, 5)  # SW_SHOW
        user32.SetForegroundWindow(hwnd)
    except Exception:
        pass


def _apply_icon_to_windows(hwnds: list[int]) -> None:
    if sys.platform != "win32" or not hwnds:
        return
    icon_path = _get_app_icon_path()
    if not icon_path:
        return
    try:
        user32 = ctypes.windll.user32
        IMAGE_ICON = 1
        LR_LOADFROMFILE = 0x0010
        LR_DEFAULTSIZE = 0x0040
        WM_SETICON = 0x0080
        ICON_SMALL = 0
        ICON_BIG = 1
        GCLP_HICON = -14
        GCLP_HICONSM = -34

        hicon_small = user32.LoadImageW(None, icon_path, IMAGE_ICON, 16, 16, LR_LOADFROMFILE)
        hicon_big = user32.LoadImageW(None, icon_path, IMAGE_ICON, 48, 48, LR_LOADFROMFILE | LR_DEFAULTSIZE)
        for hwnd in hwnds:
            if hicon_small:
                user32.SendMessageW(hwnd, WM_SETICON, ICON_SMALL, hicon_small)
            if hicon_big:
                user32.SendMessageW(hwnd, WM_SETICON, ICON_BIG, hicon_big)
            try:
                if hasattr(user32, "SetClassLongPtrW"):
                    if hicon_big:
                        user32.SetClassLongPtrW(hwnd, GCLP_HICON, hicon_big)
                    if hicon_small:
                        user32.SetClassLongPtrW(hwnd, GCLP_HICONSM, hicon_small)
            except Exception:
                pass
    except Exception:
        pass


def _find_app_browser() -> str | None:
    """Find Edge or Chrome executable on Windows to open in standalone --app window mode."""
    local_app = os.environ.get("LOCALAPPDATA", "")
    candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.join(local_app, r"Google\Chrome\Application\chrome.exe") if local_app else None,
        shutil.which("msedge"),
        shutil.which("chrome"),
    ]
    for path in candidates:
        if path and os.path.exists(path):
            return path
    return None


def _launch_browser_window(browser: str, url: str) -> subprocess.Popen:
    """Launch Edge/Chrome in standalone app mode WITHOUT CREATE_NO_WINDOW so it always displays."""
    profile_dir = _get_browser_profile_dir()
    args = [
        browser,
        f"--app={url}",
        f"--user-data-dir={profile_dir}",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-background-mode",
        "--disable-features=msEdgeStartupBoost",
        "--new-window",
        "--start-maximized",
        "--window-size=1366,820",
    ]
    return subprocess.Popen(
        args,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def _shutdown_app(proc: subprocess.Popen | None = None) -> None:
    """Cleanly stop browser helper, SQLite connections, uvicorn, and exit EXE with zero ghost process."""
    global _SHUTDOWN_STARTED
    with _SHUTDOWN_LOCK:
        if _SHUTDOWN_STARTED:
            return
        _SHUTDOWN_STARTED = True

    logging.info("Shutting down Nexora POS cleanly...")
    if proc is not None and proc.poll() is None:
        try:
            proc.terminate()
            proc.wait(timeout=1.5)
        except Exception:
            try:
                proc.kill()
            except Exception:
                pass

    try:
        if _SERVER_REF is not None:
            _SERVER_REF.should_exit = True
    except Exception:
        pass

    try:
        db_engine.dispose()
    except Exception:
        pass

    time.sleep(0.35)
    os._exit(0)


def _open_and_watch_window(port: int, url: str) -> None:
    if not _wait_for_server(port, timeout=20.0):
        logging.error("Backend server did not become ready on port %s", port)
        _show_error_box(
            "Nexora Homeopathic POS",
            "Local server could not start in time. Please try launching again.",
        )
        _shutdown_app()
        return

    proc: subprocess.Popen | None = None
    browser = _find_app_browser()
    if browser:
        try:
            proc = _launch_browser_window(browser, url)
        except Exception:
            logging.error("Browser launch failed:\n%s", traceback.format_exc())
            proc = None

    if proc is None:
        webbrowser.open(url)

    # Non-Windows fallback
    if sys.platform != "win32":
        if proc is not None:
            proc.wait()
            _shutdown_app(proc)
        return

    # Phase 1: Wait up to 25 seconds for the Nexora window to appear on screen
    window_appeared = False
    deadline = time.time() + 25.0
    while time.time() < deadline:
        hwnds = _find_nexora_windows(port)
        if hwnds:
            window_appeared = True
            _apply_icon_to_windows(hwnds)
            _focus_window(hwnds[0])
            break
        time.sleep(0.3)

    # Fallback if Edge/Chrome didn't render a window (e.g., policy block)
    if not window_appeared:
        logging.warning("App window not detected in 25s; falling back to default browser.")
        webbrowser.open(url)
        fallback_deadline = time.time() + 15.0
        while time.time() < fallback_deadline:
            hwnds = _find_nexora_windows(port)
            if hwnds:
                window_appeared = True
                _focus_window(hwnds[0])
                break
            time.sleep(0.4)

    if not window_appeared:
        logging.error("No visible Nexora window appeared; shutting down to prevent ghost process.")
        _shutdown_app(proc)
        return

    # Phase 2: Monitor the visible window; exit immediately once the user closes it
    icon_ticks = 0
    missing_ticks = 0
    while True:
        hwnds = _find_nexora_windows(port)
        if hwnds:
            missing_ticks = 0
            if icon_ticks < 6:
                _apply_icon_to_windows(hwnds)
                icon_ticks += 1
        else:
            missing_ticks += 1
            # 3 consecutive checks (~1.5s) avoids false exit during F5 page reload
            if missing_ticks >= 3:
                _shutdown_app(proc)
                return
        time.sleep(0.5)


def main() -> None:
    global _SERVER_REF
    preferred_port = int(os.getenv("PORT", "8000"))

    # If Nexora POS is ALREADY running on the preferred port, focus its window & exit cleanly
    if _is_port_open(preferred_port) and _is_nexora_healthy(preferred_port):
        existing_windows = _find_nexora_windows(preferred_port)
        if existing_windows:
            _focus_window(existing_windows[0])
            return
        # Server is running but window was closed/hidden -> open a window to it and exit
        url = f"http://127.0.0.1:{preferred_port}"
        browser = _find_app_browser()
        if browser:
            try:
                _launch_browser_window(browser, url)
                return
            except Exception:
                pass
        webbrowser.open(url)
        return

    # Pick preferred port (or next free port if another app is using 8000)
    port = _pick_free_port(preferred_port)
    url = f"http://127.0.0.1:{port}"
    logging.info("Starting Nexora POS on %s", url)

    config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning", use_colors=False)
    server = uvicorn.Server(config)
    _SERVER_REF = server

    threading.Thread(target=_open_and_watch_window, args=(port, url), daemon=True).start()
    try:
        server.run()
    except Exception as exc:
        logging.error("Server crashed:\n%s", traceback.format_exc())
        _show_error_box("Nexora Homeopathic POS — Error", f"Server error:\n{exc}")
    finally:
        _shutdown_app()


if __name__ == "__main__":
    main()
