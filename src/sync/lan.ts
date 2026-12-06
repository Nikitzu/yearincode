import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { createSocket } from 'node:dgram';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { writeFile, mkdir } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { validateStats } from '../stats/schema.js';
import { beaconId, keyFor } from './code.js';

export const BEACON_PORT = 47823;
export const MAX_BYTES = 8 * 1024 * 1024;
const MAX_FAILURES = 20;

export function seal(key: Buffer, plain: Buffer): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}

export function open(key: Buffer, sealed: Buffer): Buffer {
  const d = createDecipheriv('aes-256-gcm', key, sealed.subarray(0, 12));
  d.setAuthTag(sealed.subarray(12, 28));
  return Buffer.concat([d.update(sealed.subarray(28)), d.final()]);
}

export interface Collector extends EventEmitter {
  port: number;
  close(): void;
}

export async function startCollector(opts: { code: string; folder: string; port?: number; broadcast?: boolean; timeoutMs?: number; maxBytes?: number }): Promise<Collector> {
  const key = keyFor(opts.code);
  const maxBytes = opts.maxBytes ?? MAX_BYTES;
  const events = new EventEmitter() as Collector;
  let failures = 0;
  let closed = false;
  const server = createServer((req, res) => {
    const reject = (status: number, reason: string) => {
      events.emit('rejected', reason);
      res.writeHead(status).end();
      if (status === 401 && ++failures >= MAX_FAILURES) shutdown();
    };
    if (req.method !== 'POST' || req.url !== '/yearincode/v1') return reject(404, 'unknown request');
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(413, 'too large');
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on('end', async () => {
      if (size > maxBytes) return;
      let stats;
      try {
        stats = validateStats(JSON.parse(open(key, Buffer.concat(chunks)).toString('utf8')), 'received file');
      } catch {
        return reject(401, 'wrong code or damaged file');
      }
      await mkdir(opts.folder, { recursive: true });
      await writeFile(join(opts.folder, `${stats.machine}.yic.json`), JSON.stringify(stats) + '\n');
      res.writeHead(200).end();
      events.emit('received', stats.machine);
    });
  });
  await new Promise<void>((resolve) => server.listen(opts.port ?? 0, resolve));
  events.port = (server.address() as AddressInfo).port;
  const beacon = opts.broadcast === false ? undefined : createSocket({ type: 'udp4', reuseAddr: true });
  let ticker: NodeJS.Timeout | undefined;
  if (beacon) {
    beacon.bind(() => {
      beacon.setBroadcast(true);
      const msg = Buffer.from(JSON.stringify({ app: 'yearincode', v: 1, id: beaconId(key), port: events.port }));
      const tick = () => beacon.send(msg, BEACON_PORT, '255.255.255.255', () => {});
      tick();
      ticker = setInterval(tick, 1000);
    });
  }
  const timer = setTimeout(() => shutdown(), opts.timeoutMs ?? 10 * 60 * 1000);
  function shutdown() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    if (ticker) clearInterval(ticker);
    beacon?.close();
    server.close();
    server.closeAllConnections();
    events.emit('closed');
  }
  events.close = shutdown;
  return events;
}

export async function findCollector(code: string, timeoutMs = 30000): Promise<string> {
  const id = beaconId(keyFor(code));
  const sock = createSocket({ type: 'udp4', reuseAddr: true });
  try {
    return await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('no collector with that code found on this network. Check the code, or pass --to <address shown by collect>')), timeoutMs);
      sock.on('message', (msg, rinfo) => {
        try {
          const b = JSON.parse(msg.toString('utf8'));
          if (b.app === 'yearincode' && b.id === id && Number.isInteger(b.port)) {
            clearTimeout(timer);
            resolve(`${rinfo.address}:${b.port}`);
          }
        } catch {
          return;
        }
      });
      sock.on('error', reject);
      sock.bind(BEACON_PORT);
    });
  } finally {
    sock.close();
  }
}

export async function sendStats(opts: { code: string; file: string; to?: string }): Promise<void> {
  const to = opts.to ?? (await findCollector(opts.code));
  const [host, port] = [to.slice(0, to.lastIndexOf(':')), Number(to.slice(to.lastIndexOf(':') + 1))];
  const body = seal(keyFor(opts.code), readFileSync(opts.file));
  const status = await new Promise<number>((resolve, reject) => {
    const req = request({ host, port, method: 'POST', path: '/yearincode/v1', headers: { 'content-length': body.length } }, (res) => {
      res.resume();
      resolve(res.statusCode ?? 0);
    });
    req.on('error', (err: NodeJS.ErrnoException) => (err.code === 'ECONNRESET' || err.code === 'EPIPE' ? resolve(413) : reject(err)));
    req.end(body);
  });
  if (status !== 200) throw new Error(`the collector rejected the file (${status === 413 ? 'too large' : status === 401 ? 'wrong code' : 'status ' + status})`);
}
