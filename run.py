import os
import sys
import subprocess
import time
import signal
from pathlib import Path

# Color helpers for logs
def log(msg, service="System"):
    colors = {
        "System": "\033[94m[System]\033[0m",
        "Backend": "\033[92m[Backend]\033[0m",
        "Frontend": "\033[95m[Frontend]\033[0m"
    }
    prefix = colors.get(service, f"[{service}]")
    print(f"{prefix} {msg}")

def locate_npm():
    # Attempt to locate npm executable
    # Standard installation path on Windows
    std_win_path = Path("C:/Program Files/nodejs/npm.cmd")
    if std_win_path.exists():
        return str(std_win_path)
    
    # Try finding in path
    import shutil
    npm_path = shutil.which("npm")
    if npm_path:
        return npm_path
    
    log("NPM not found in PATH or standard Windows directory. Will attempt running raw 'npm'.", "System")
    return "npm"

def main():
    root_dir = Path(__file__).parent.resolve()
    backend_dir = root_dir / "backend"
    frontend_dir = root_dir / "frontend"
    
    # Locate Node / NPM
    npm_cmd = locate_npm()
    log(f"Using NPM path: {npm_cmd}")

    # Set up Python virtual environment if needed
    venv_dir = backend_dir / "venv"
    pip_cmd = sys.executable  # default to current python
    python_cmd = sys.executable

    # In Windows, check virtualenv
    if venv_dir.exists():
        if os.name == "nt":
            python_cmd = str(venv_dir / "Scripts" / "python.exe")
            pip_cmd = str(venv_dir / "Scripts" / "pip.exe")
        else:
            python_cmd = str(venv_dir / "bin" / "python")
            pip_cmd = str(venv_dir / "bin" / "pip")
        log(f"Using virtual environment python: {python_cmd}")
    else:
        log("No virtual environment found. Creating one in backend/venv...", "System")
        try:
            subprocess.run([sys.executable, "-m", "venv", str(venv_dir)], check=True)
            if os.name == "nt":
                python_cmd = str(venv_dir / "Scripts" / "python.exe")
                pip_cmd = str(venv_dir / "Scripts" / "pip.exe")
            else:
                python_cmd = str(venv_dir / "bin" / "python")
                pip_cmd = str(venv_dir / "bin" / "pip")
            log("Virtual environment created successfully.", "System")
        except Exception as e:
            log(f"Failed to create virtual environment: {e}. Using global Python instead.", "System")

    # Install backend requirements
    req_file = backend_dir / "requirements.txt"
    if req_file.exists():
        log("Installing backend dependencies...", "System")
        subprocess.run([pip_cmd, "install", "-r", str(req_file)], check=True)
    
    # Inject Node path and PYTHONPATH to subprocess environments
    child_env = os.environ.copy()
    child_env["PYTHONPATH"] = str(root_dir)
    if os.name == "nt":
        child_env["PATH"] = child_env.get("PATH", "") + ";C:\\Program Files\\nodejs"

    # Load .env file and inject into child process environment
    dotenv_path = root_dir / ".env"
    if dotenv_path.exists():
        log(f"Loading environment variables from {dotenv_path}...", "System")
        try:
            with open(dotenv_path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#"):
                        continue
                    if "=" in line:
                        key, val = line.split("=", 1)
                        key = key.strip()
                        val = val.strip()
                        if val.startswith('"') and val.endswith('"'):
                            val = val[1:-1]
                        elif val.startswith("'") and val.endswith("'"):
                            val = val[1:-1]
                        val = val.replace('\\n', '\n')
                        child_env[key] = val
        except Exception as e:
            log(f"Failed to parse .env file: {e}", "System")

    # Check if frontend node_modules exists, if not run npm install
    if not (frontend_dir / "node_modules").exists():
        log("Frontend node_modules not found. Installing dependencies...", "System")
        # Ensure we run this in frontend directory
        subprocess.run([npm_cmd, "install"], cwd=str(frontend_dir), shell=True, env=child_env, check=True)

    # Launch Backend
    log("Starting FastAPI Backend...", "System")
    backend_proc = subprocess.Popen(
        [python_cmd, "main.py"],
        cwd=str(backend_dir),
        env=child_env
    )

    # Launch Frontend
    log("Starting Vite Frontend...", "System")
    # For Windows cmd shell execution
    frontend_proc = subprocess.Popen(
        [npm_cmd, "run", "dev"],
        cwd=str(frontend_dir),
        shell=True,
        env=child_env
    )

    log("Both servers are running! Press Ctrl+C to stop.", "System")
    
    try:
        while True:
            # Check if any process died
            b_status = backend_proc.poll()
            f_status = frontend_proc.poll()
            
            if b_status is not None:
                log(f"Backend exited unexpectedly with code {b_status}", "System")
                break
            if f_status is not None:
                log(f"Frontend exited unexpectedly with code {f_status}", "System")
                break
                
            time.sleep(1)
    except KeyboardInterrupt:
        log("Shutting down servers...", "System")
    finally:
        # Clean termination
        if os.name == "nt":
            # On Windows, Taskkill helps terminate child processes spawned by shell=True
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(backend_proc.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(frontend_proc.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        else:
            backend_proc.terminate()
            frontend_proc.terminate()
            backend_proc.wait()
            frontend_proc.wait()
        log("Goodbye!", "System")

if __name__ == "__main__":
    main()
