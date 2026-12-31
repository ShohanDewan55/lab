"""Real-time WebSocket simulation loop and playback state controller."""

from __future__ import annotations

import asyncio
import json
from typing import Any, Dict

from fastapi import WebSocket, WebSocketDisconnect

from .dispatcher import dispatch_compute
from .physics import PhysicsSimulationState
from .physics_advanced import FluidDynamicsState

_STATEFUL_PHYSICS = {"double_pendulum", "gravity", "particles", "em_field", "lorenz", "fluid_dynamics"}


class SimulationSession:
    def __init__(self) -> None:
        self.module: str = "physics"
        self.subtype: str = "double_pendulum"
        self.params: Dict[str, Any] = {}
        self.playing: bool = False
        self.speed: float = 1.0
        self.t: float = 0.0
        self.physics_engine = PhysicsSimulationState(subtype="double_pendulum", params={})
        self.fluid_engine: FluidDynamicsState | None = None

    def configure(self, module: str, subtype: str, params: Dict[str, Any], reset: bool = False) -> Dict[str, Any]:
        changed = (module != self.module) or (subtype != self.subtype) or reset
        self.module = module
        self.subtype = subtype
        self.params = dict(params or {})

        if self.module == "physics" and self.subtype == "fluid_dynamics":
            if changed or self.fluid_engine is None:
                self.t = 0.0
                self.fluid_engine = FluidDynamicsState(params=self.params)
                return self.fluid_engine.snapshot()
            self.fluid_engine.update_params(self.params)
            return self.fluid_engine.snapshot()

        if self.module == "physics" and self.subtype in _STATEFUL_PHYSICS:
            if changed:
                self.t = 0.0
                return self.physics_engine.reset(subtype=self.subtype, params=self.params)
            self.physics_engine.update_params(self.params)
            return self.physics_engine.snapshot()

        if changed:
            self.t = 0.0
        return self.evaluate_frame(dt=0.0)

    def evaluate_frame(self, dt: float) -> Dict[str, Any]:
        scaled_dt = dt * self.speed
        if self.module == "physics" and self.subtype == "fluid_dynamics":
            if self.fluid_engine is None:
                self.fluid_engine = FluidDynamicsState(params=self.params)
            if scaled_dt > 0:
                data = self.fluid_engine.step(scaled_dt)
                self.t = self.fluid_engine.t
                return data
            return self.fluid_engine.snapshot()

        if self.module == "physics" and self.subtype in _STATEFUL_PHYSICS:
            if scaled_dt > 0:
                data = self.physics_engine.step(scaled_dt)
                self.t = self.physics_engine.t
                return data
            return self.physics_engine.snapshot()

        self.t += scaled_dt
        return dispatch_compute(self.module, self.subtype, self.params, t_val=self.t)


async def handle_simulation_websocket(websocket: WebSocket) -> None:
    await websocket.accept()
    session = SimulationSession()

    async def send_frame(data: Dict[str, Any]) -> None:
        await websocket.send_text(
            json.dumps({
                "type": "frame",
                "playing": session.playing,
                "speed": session.speed,
                "module": session.module,
                "subtype": session.subtype,
                "data": data,
            })
        )

    await send_frame(session.evaluate_frame(0.0))

    async def receiver_loop() -> None:
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            action = msg.get("action")
            try:
                if action == "configure":
                    module = str(msg.get("module", session.module))
                    subtype = str(msg.get("subtype", session.subtype))
                    params = dict(msg.get("params", {}))
                    reset = bool(msg.get("reset", False))
                    frame = session.configure(module, subtype, params, reset=reset)
                    await send_frame(frame)
                elif action == "play":
                    session.playing = True
                    await send_frame(session.evaluate_frame(0.0))
                elif action == "pause":
                    session.playing = False
                    await send_frame(session.evaluate_frame(0.0))
                elif action == "reset":
                    session.playing = False
                    session.t = 0.0
                    frame = session.configure(session.module, session.subtype, session.params, reset=True)
                    await send_frame(frame)
                elif action == "step":
                    session.playing = False
                    frame = session.evaluate_frame(0.033)
                    await send_frame(frame)
                elif action == "set_speed":
                    session.speed = max(0.1, min(5.0, float(msg.get("speed", 1.0))))
                    await send_frame(session.evaluate_frame(0.0))
                elif action == "update_params":
                    params = dict(msg.get("params", {}))
                    frame = session.configure(session.module, session.subtype, params, reset=False)
                    await send_frame(frame)
            except Exception as exc:
                await websocket.send_text(json.dumps({"type": "error", "error": str(exc)}))

    async def streamer_loop() -> None:
        while True:
            if session.playing and session.module != "fractals":
                try:
                    frame = session.evaluate_frame(0.033)
                    await send_frame(frame)
                except Exception as exc:
                    session.playing = False
                    await websocket.send_text(json.dumps({"type": "error", "error": str(exc)}))
                await asyncio.sleep(0.038)
            else:
                await asyncio.sleep(0.08)

    try:
        recv_task = asyncio.create_task(receiver_loop())
        stream_task = asyncio.create_task(streamer_loop())
        done, pending = await asyncio.wait(
            [recv_task, stream_task],
            return_when=asyncio.FIRST_COMPLETED,
        )
        for task in pending:
            task.cancel()
        for task in done:
            exc = task.exception()
            if exc and not isinstance(exc, WebSocketDisconnect):
                raise exc
    except WebSocketDisconnect:
        pass
