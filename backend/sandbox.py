"""Hardened Python code execution sandbox with AST validation, concurrency limits, OS rlimits, and network isolation."""

from __future__ import annotations

import ast
import json
import os
import subprocess
import sys
import threading
import time
from typing import Any, Dict

_SANDBOX_SEMAPHORE = threading.BoundedSemaphore(value=3)

ALLOWED_IMPORTS = {
    "math",
    "cmath",
    "statistics",
    "random",
    "numpy",
    "scipy",
    "scipy.integrate",
    "scipy.optimize",
    "scipy.linalg",
    "scipy.signal",
    "scipy.special",
    "scipy.fft",
    "scipy.stats",
    "sympy",
    "matplotlib",
    "matplotlib.pyplot",
}

FORBIDDEN_NAMES = {
    "open",
    "exec",
    "eval",
    "compile",
    "__import__",
    "getattr",
    "setattr",
    "delattr",
    "globals",
    "locals",
    "vars",
    "dir",
    "input",
    "breakpoint",
    "memoryview",
    "exit",
    "quit",
    "help",
    "os",
    "sys",
    "socket",
    "subprocess",
    "ctypes",
    "shutil",
    "pathlib",
    "urllib",
    "http",
    "requests",
}


def validate_sandbox_ast(code: str) -> None:
    if not code or not code.strip():
        raise ValueError("Code editor is empty.")
    if len(code) > 10000:
        raise ValueError("Code exceeds maximum length of 10,000 characters.")

    try:
        tree = ast.parse(code, mode="exec")
    except SyntaxError as exc:
        raise ValueError(f"SyntaxError on line {exc.lineno}: {exc.msg}") from exc

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                if alias.name not in ALLOWED_IMPORTS:
                    raise ValueError(
                        f"Blocked import '{alias.name}'. Allowed scientific modules: math, numpy, scipy, sympy, matplotlib."
                    )
        elif isinstance(node, ast.ImportFrom):
            mod = node.module or ""
            if node.level != 0 or mod not in ALLOWED_IMPORTS:
                raise ValueError(
                    f"Blocked import from '{mod}'. Allowed scientific modules: math, numpy, scipy, sympy, matplotlib."
                )
        elif isinstance(node, ast.Name):
            if node.id in FORBIDDEN_NAMES or node.id.startswith("__"):
                raise ValueError(f"Restricted identifier '{node.id}' is not permitted in the sandbox.")
        elif isinstance(node, ast.Attribute):
            if node.attr.startswith("_"):
                raise ValueError(f"Access to private/dunder attribute '{node.attr}' is blocked in the sandbox.")


_RUNNER_SCRIPT = r"""
import base64
import contextlib
import io
import json
import math
import resource
import sys
import traceback

try:
    resource.setrlimit(resource.RLIMIT_CPU, (4, 4))
    resource.setrlimit(resource.RLIMIT_AS, (1536 * 1024 * 1024, 1536 * 1024 * 1024))
    resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
except Exception:
    pass

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import scipy
import sympy as sp

BLOCKED_PREFIXES = (
    "socket", "_socket", "ssl", "_ssl", "http", "urllib", "ftplib", "smtplib",
    "poplib", "imaplib", "telnetlib", "subprocess", "multiprocessing",
    "ctypes", "pty", "fcntl", "webbrowser", "asyncio.subprocess",
)

class _NetworkBlocker:
    def find_spec(self, fullname, path=None, target=None):
        root = fullname.split(".")[0]
        if fullname in BLOCKED_PREFIXES or root in BLOCKED_PREFIXES:
            raise PermissionError(f"Access to restricted system/network module '{fullname}' is blocked in sandbox.")
        return None

sys.meta_path.insert(0, _NetworkBlocker())

plt.rcParams.update({
    "figure.facecolor": "#0B1120",
    "axes.facecolor": "#0F172A",
    "axes.edgecolor": "#334155",
    "axes.labelcolor": "#CBD5E1",
    "xtick.color": "#94A3B8",
    "ytick.color": "#94A3B8",
    "text.color": "#F8FAFC",
    "grid.color": "#1E293B",
})

ALLOWED_IMPORTS = {
    "math", "cmath", "statistics", "random",
    "numpy", "scipy", "scipy.integrate", "scipy.optimize",
    "scipy.linalg", "scipy.signal", "scipy.special", "scipy.fft", "scipy.stats",
    "sympy", "matplotlib", "matplotlib.pyplot",
}

real_import = __import__
def safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    if level != 0 or name not in ALLOWED_IMPORTS:
        raise ImportError(f"Module '{name}' is not allowed in the sandbox.")
    return real_import(name, globals, locals, fromlist, level)

safe_builtins = {
    "__import__": safe_import,
    "abs": abs, "all": all, "any": any, "bin": bin, "bool": bool,
    "complex": complex, "dict": dict, "divmod": divmod, "enumerate": enumerate,
    "filter": filter, "float": float, "format": format, "frozenset": frozenset,
    "hex": hex, "int": int, "isinstance": isinstance, "len": len, "list": list,
    "map": map, "max": max, "min": min, "oct": oct, "ord": ord, "pow": pow,
    "print": print, "range": range, "repr": repr, "reversed": reversed,
    "round": round, "set": set, "slice": slice, "sorted": sorted, "str": str,
    "sum": sum, "tuple": tuple, "zip": zip,
    "ValueError": ValueError, "TypeError": TypeError, "ZeroDivisionError": ZeroDivisionError,
    "PermissionError": PermissionError, "Exception": Exception,
}

payload = json.loads(sys.stdin.read())
code = payload["code"]

env = {
    "__builtins__": safe_builtins,
    "np": np,
    "numpy": np,
    "scipy": scipy,
    "sp": sp,
    "sympy": sp,
    "plt": plt,
    "math": math,
}

stdout_buf = io.StringIO()
stderr_buf = io.StringIO()
image_b64 = None
error_msg = None

try:
    with contextlib.redirect_stdout(stdout_buf), contextlib.redirect_stderr(stderr_buf):
        exec(compile(code, "<sandbox>", "exec"), env, env)
    if plt.get_fignums():
        fig = plt.gcf()
        fig.tight_layout()
        img_buf = io.BytesIO()
        fig.savefig(img_buf, format="png", dpi=150)
        plt.close("all")
        image_b64 = "data:image/png;base64," + base64.b64encode(img_buf.getvalue()).decode("ascii")
except Exception:
    error_msg = traceback.format_exc(limit=4)

print(json.dumps({
    "stdout": stdout_buf.getvalue()[:12000],
    "stderr": stderr_buf.getvalue()[:4000],
    "image_base64": image_b64,
    "error": error_msg,
}))
"""


def execute_sandbox_code(code: str) -> Dict[str, Any]:
    t0 = time.perf_counter()
    try:
        validate_sandbox_ast(code)
    except ValueError as exc:
        return {
            "ok": False,
            "stdout": "",
            "stderr": "",
            "image_base64": None,
            "error": str(exc),
            "elapsed_ms": round((time.perf_counter() - t0) * 1000.0, 2),
        }

    acquired = _SANDBOX_SEMAPHORE.acquire(timeout=2.5)
    if not acquired:
        return {
            "ok": False,
            "stdout": "",
            "stderr": "",
            "image_base64": None,
            "error": "Sandbox concurrency limit reached (max 3 simultaneous executions). Please retry in a moment.",
            "elapsed_ms": round((time.perf_counter() - t0) * 1000.0, 2),
        }

    clean_env = {
        "PATH": os.environ.get("PATH", "/usr/bin:/bin"),
        "MPLBACKEND": "Agg",
        "HOME": "/tmp",
        "OPENBLAS_NUM_THREADS": "1",
        "OMP_NUM_THREADS": "1",
    }

    try:
        proc = subprocess.run(
            [sys.executable, "-I", "-c", _RUNNER_SCRIPT],
            input=json.dumps({"code": code}),
            capture_output=True,
            text=True,
            timeout=5.0,
            env=clean_env,
            start_new_session=True,
        )
    except subprocess.TimeoutExpired:
        return {
            "ok": False,
            "stdout": "",
            "stderr": "",
            "image_base64": None,
            "error": "Execution timed out after 5.0 seconds (CPU/wall-clock limit enforced).",
            "elapsed_ms": 5000.0,
        }
    finally:
        _SANDBOX_SEMAPHORE.release()

    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    if proc.returncode != 0:
        return {
            "ok": False,
            "stdout": proc.stdout[:4000],
            "stderr": proc.stderr[:4000],
            "image_base64": None,
            "error": proc.stderr.strip() or f"Sandbox process exited with code {proc.returncode} (resource limit exceeded).",
            "elapsed_ms": elapsed_ms,
        }

    try:
        parsed = json.loads(proc.stdout)
    except json.JSONDecodeError:
        return {
            "ok": False,
            "stdout": proc.stdout[:4000],
            "stderr": proc.stderr[:4000],
            "image_base64": None,
            "error": "Sandbox output could not be decoded.",
            "elapsed_ms": elapsed_ms,
        }

    return {
        "ok": parsed.get("error") is None,
        "stdout": parsed.get("stdout", ""),
        "stderr": parsed.get("stderr", ""),
        "image_base64": parsed.get("image_base64"),
        "error": parsed.get("error"),
        "elapsed_ms": elapsed_ms,
    }
