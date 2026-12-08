import subprocess
import sys
import os

NPM = "npm.cmd" if os.name == "nt" else "npm"

COMMANDS = (
    ("format", [NPM, "run", "format:check"]),
    ("typecheck", [NPM, "run", "typecheck"]),
    ("lint", [NPM, "run", "lint"]),
    ("unit-tests", [NPM, "test", "--", "--run"]),
    ("scipy-fixtures", [sys.executable, "scripts/verify_scipy.py"]),
    ("build", [NPM, "run", "build"]),
    ("audit", [NPM, "audit"]),
)

failures = []
for name, command in COMMANDS:
    print(f"[RUN] {name}: {' '.join(command)}")
    completed = subprocess.run(command, cwd=".", check=False)
    if completed.returncode != 0:
        failures.append(name)
        print(f"[FAIL] {name}")
    else:
        print(f"[PASS] {name}")

if failures:
    print("[BLOCKED] Release preflight failed:", ", ".join(failures))
    raise SystemExit(1)

print("[PASS] Release preflight completed. No commit or tag was created.")
