import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import httpProxy from 'http-proxy';

const PORT = Number(process.env.PORT || 3000);
const FASTAPI_HOST = '127.0.0.1';
const FASTAPI_PORT = 8010;
const FASTAPI_TARGET = `http://${FASTAPI_HOST}:${FASTAPI_PORT}`;

function getVenvPython(): string {
  return path.resolve(process.cwd(), '.venv/bin/python');
}

function runCommandAsync(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env,
    });
    let stderr = '';
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(' ')} exited with ${code}: ${stderr.slice(-400)}`));
    });
  });
}

async function ensurePythonEnvironment(): Promise<string> {
  const venvPython = getVenvPython();
  if (fs.existsSync(venvPython)) {
    return venvPython;
  }

  console.log('[FastAPI] Bootstrapping .venv and scientific Python packages...');
  await runCommandAsync('python3', ['-m', 'venv', '.venv', '--without-pip']);
  await runCommandAsync('curl', ['-sS', 'https://bootstrap.pypa.io/get-pip.py', '-o', '/tmp/get-pip.py']);
  await runCommandAsync(venvPython, ['/tmp/get-pip.py', '--no-warn-script-location']);
  fs.rmSync('/tmp/get-pip.py', { force: true });
  await runCommandAsync(venvPython, [
    '-m',
    'pip',
    'install',
    '--no-cache-dir',
    '-r',
    path.resolve(process.cwd(), 'backend/requirements.txt'),
  ]);
  console.log('[FastAPI] Python environment ready.');
  return venvPython;
}

function startFastApiBackend(pythonBin: string): ChildProcess {
  const proc = spawn(
    pythonBin,
    [
      '-m',
      'uvicorn',
      'backend.main:app',
      '--host',
      FASTAPI_HOST,
      '--port',
      String(FASTAPI_PORT),
      '--log-level',
      'warning',
    ],
    {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PYTHONUNBUFFERED: '1', MPLBACKEND: 'Agg' },
    },
  );

  proc.stdout?.on('data', (chunk: Buffer) => {
    const text = chunk.toString().trim();
    if (text) console.log(`[FastAPI] ${text}`);
  });
  proc.stderr?.on('data', (chunk: Buffer) => {
    const text = chunk.toString().trim();
    if (text) console.error(`[FastAPI] ${text}`);
  });
  proc.on('exit', (code) => {
    console.log(`[FastAPI] exited with code ${code}`);
  });
  return proc;
}

async function main() {
  const app = express();
  const proxy = httpProxy.createProxyServer({
    target: FASTAPI_TARGET,
    ws: true,
    changeOrigin: true,
  });

  proxy.on('error', (err, _req, resOrSocket) => {
    if (resOrSocket && 'writeHead' in resOrSocket) {
      const res = resOrSocket as http.ServerResponse;
      if (!res.headersSent) {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ detail: `FastAPI backend starting or unavailable: ${err.message}` }));
      }
    } else if (resOrSocket && 'destroy' in resOrSocket) {
      resOrSocket.destroy();
    }
  });

  app.use('/api', (req, res) => {
    req.url = `/api${req.url}`;
    proxy.web(req, res, { target: FASTAPI_TARGET });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);

  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => {
      socket.destroy();
    });
    if (req.url && req.url.startsWith('/ws')) {
      proxy.ws(req, socket, head, { target: FASTAPI_TARGET });
    } else {
      socket.destroy();
    }
  });

  let fastApiProc: ChildProcess | null = null;
  const cleanup = () => {
    if (fastApiProc && !fastApiProc.killed) {
      fastApiProc.kill('SIGTERM');
    }
  };
  process.on('SIGINT', () => {
    cleanup();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    cleanup();
    process.exit(0);
  });
  process.on('exit', cleanup);

  // Listen on port 3000 immediately, while ensuring Python + FastAPI on port 8010
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Math & Science Visual Lab listening on http://0.0.0.0:${PORT}`);
  });

  ensurePythonEnvironment()
    .then((pythonBin) => {
      fastApiProc = startFastApiBackend(pythonBin);
    })
    .catch((err) => {
      console.error('[FastAPI] Failed to initialize Python backend:', err);
    });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
