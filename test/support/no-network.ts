import dgram from 'node:dgram';
import dns from 'node:dns';
import net from 'node:net';

const LOCAL = /^(127\.|::1$|::ffff:127\.|localhost$)/;
const blocked = (host: unknown): never => {
  throw new Error(`network call blocked in test: ${String(host)}`);
};

const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (this: net.Socket, ...args: any[]) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  if (first && typeof first === 'object') {
    if (!first.path && !LOCAL.test(String(first.host ?? 'localhost'))) blocked(first.host);
  } else if (!LOCAL.test(String(args[1] ?? 'localhost'))) {
    blocked(args[1]);
  }
  return (connect as any).apply(this, args);
} as any;

const send = dgram.Socket.prototype.send;
dgram.Socket.prototype.send = function (this: dgram.Socket, ...args: any[]) {
  const host = args.find((a, i) => i > 0 && typeof a === 'string');
  if (!LOCAL.test(String(host))) blocked(host);
  return (send as any).apply(this, args);
} as any;

const lookup = dns.promises.lookup;
dns.promises.lookup = (async (host: string, ...rest: unknown[]) => {
  if (!LOCAL.test(host)) blocked(host);
  return (lookup as any)(host, ...rest);
}) as any;
