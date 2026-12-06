import { createHash } from 'node:crypto';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export const hashId = (namespace: string, raw: string) => sha(namespace + '\0' + raw);
export const hashProject = (raw: string) => sha('project\0' + raw).slice(0, 12);
