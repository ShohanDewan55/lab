"""FastAPI entrypoint connecting mathematics, physics, fractals, waves, chemistry/biology, export, comparison, and sandbox."""

from __future__ import annotations

from typing import Any, Dict

import matplotlib
import numpy as np
import scipy
import sympy
from fastapi import FastAPI, HTTPException, Response, WebSocket
from pydantic import BaseModel, Field

from .animation import handle_simulation_websocket
from .chem_bio import balance_chemical_equation, get_periodic_table_data
from .dispatcher import dispatch_compute
from .export_service import export_visualization
from .sandbox import execute_sandbox_code

app = FastAPI(title="Math & Science Visual Lab API", version="2.0.0")


class ComputeRequest(BaseModel):
    module: str
    subtype: str
    params: Dict[str, Any] = Field(default_factory=dict)
    t: float = 0.0


class CompareRequest(BaseModel):
    module: str
    subtype: str
    params_a: Dict[str, Any] = Field(default_factory=dict)
    params_b: Dict[str, Any] = Field(default_factory=dict)
    t: float = 0.0


class ExportRequest(BaseModel):
    module: str
    subtype: str
    params: Dict[str, Any] = Field(default_factory=dict)
    format: str = "png"
    t: float = 0.0


class BalanceEquationRequest(BaseModel):
    equation: str


class SandboxRequest(BaseModel):
    code: str


@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "connected",
        "backend": "FastAPI",
        "libraries": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sympy.__version__,
            "matplotlib": matplotlib.__version__,
        },
    }


@app.get("/api/periodic-table")
def periodic_table() -> Dict[str, Any]:
    return {"elements": get_periodic_table_data()}


@app.post("/api/balance-equation")
def balance_equation(req: BalanceEquationRequest) -> Dict[str, Any]:
    try:
        return balance_chemical_equation(req.equation)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/compute")
def compute(req: ComputeRequest) -> Dict[str, Any]:
    try:
        return dispatch_compute(req.module, req.subtype, req.params, t_val=req.t)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Computation error: {exc}") from exc


@app.post("/api/compare")
def compare(req: CompareRequest) -> Dict[str, Any]:
    try:
        a = dispatch_compute(req.module, req.subtype, req.params_a, t_val=req.t)
        b = dispatch_compute(req.module, req.subtype, req.params_b, t_val=req.t)
        return {"a": a, "b": b}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Comparison computation error: {exc}") from exc


@app.post("/api/export")
def export_plot(req: ExportRequest) -> Response:
    try:
        content, media_type, filename = export_visualization(
            module=req.module,
            subtype=req.subtype,
            params=req.params,
            fmt=req.format,
            t_val=req.t,
        )
        return Response(
            content=content,
            media_type=media_type,
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Export failed: {exc}") from exc


@app.post("/api/sandbox/execute")
def sandbox_execute(req: SandboxRequest) -> Dict[str, Any]:
    return execute_sandbox_code(req.code)


@app.websocket("/ws/sim")
async def websocket_sim(websocket: WebSocket) -> None:
    await handle_simulation_websocket(websocket)
