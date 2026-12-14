"""Run Reader regression checks against one build. Supply an origin, optionally --large."""
from pathlib import Path
import argparse
import subprocess
import sys

parser = argparse.ArgumentParser()
parser.add_argument("origin")
parser.add_argument("--large", action="store_true", help="Include 500 MiB and one byte over the limit")
args = parser.parse_args()
project = Path(__file__).resolve().parents[1]
failed = []
for suite in ("verify-reading-room.mjs", "verify-reader-navigation.mjs",
              "verify-reader-password.mjs", "verify-reader-queue.mjs", "verify-reading-room-browser.py",
              "verify-reader-phase-two.py", "verify-reader-studio.py", "verify-reader-personal.py",
              "verify-reader-qa.py"):
    print("Running", suite, flush=True)
    path = str(project / "checks" / suite)
    command = ["node", "--experimental-strip-types", path] if suite.endswith(".mjs") else [
        sys.executable, "-Bu", path, args.origin]
    if args.large and suite == "verify-reader-phase-two.py":
        command.append("--large")
    if subprocess.run(command, cwd=project).returncode:
        failed.append(suite)
if failed:
    sys.exit("Failed Reader checks: " + ", ".join(failed))
print("PASS six-phase Reader regression")
