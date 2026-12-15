import net from 'node:net';

export const ZK_CMD = {
  CONNECT: 1000,
  EXIT: 1001,
  ENABLE_DEVICE: 1002,
  DISABLE_DEVICE: 1003,
  ACK_OK: 2000,
  ACK_ERROR: 2001,
  ACK_DATA: 2002,
  ACK_UNAUTH: 2005,
  PREPARE_DATA: 1500,
  DATA: 1501,
  FREE_DATA: 1502,
  ATTLOG_RRQ: 13,
  AUTH: 1102,
} as const;

const TCP_MAGIC = Buffer.from([0x50, 0x50, 0x82, 0x7d]);
const USHRT_MAX = 65535;

export interface RawZkAttendanceRecord {
  pin: string;
  timestamp: string;
  date: string;
  time: string;
  punchState: 'in' | 'out' | 'break_out' | 'break_in' | 'ot_in' | 'ot_out' | 'unknown';
  verifyMode: string;
}

export function createZkChecksum(buf: Buffer): number {
  let chksum = 0;
  let i = 0;
  while (i + 1 < buf.length) {
    chksum += buf.readUInt16LE(i);
    if (chksum > USHRT_MAX) {
      chksum -= USHRT_MAX;
    }
    i += 2;
  }
  if (i < buf.length) {
    chksum += buf[i];
    if (chksum > USHRT_MAX) {
      chksum -= USHRT_MAX;
    }
  }
  chksum = ~chksum;
  while (chksum < 0) {
    chksum += USHRT_MAX;
  }
  return chksum & 0xffff;
}

export function encodeZkTcpPacket(
  command: number,
  sessionId: number,
  replyId: number,
  data: Buffer = Buffer.alloc(0)
): Buffer {
  const inner = Buffer.alloc(8 + data.length);
  inner.writeUInt16LE(command & 0xffff, 0);
  inner.writeUInt16LE(0, 2);
  inner.writeUInt16LE(sessionId & 0xffff, 4);
  inner.writeUInt16LE(replyId & 0xffff, 6);
  if (data.length > 0) {
    data.copy(inner, 8);
  }
  const chksum = createZkChecksum(inner);
  inner.writeUInt16LE(chksum, 2);

  const top = Buffer.alloc(8 + inner.length);
  TCP_MAGIC.copy(top, 0);
  top.writeUInt32LE(inner.length, 4);
  inner.copy(top, 8);
  return top;
}

export function extractZkTcpPacket(buf: Buffer): {
  packet: { command: number; checksum: number; sessionId: number; replyId: number; payload: Buffer } | null;
  rest: Buffer;
} {
  if (buf.length < 8) {
    return { packet: null, rest: buf };
  }
  // Find magic header if out of sync
  const magicIdx = buf.indexOf(TCP_MAGIC);
  if (magicIdx === -1) {
    return { packet: null, rest: buf.subarray(Math.max(0, buf.length - 3)) };
  }
  const aligned = magicIdx > 0 ? buf.subarray(magicIdx) : buf;
  if (aligned.length < 8) {
    return { packet: null, rest: aligned };
  }
  const innerLen = aligned.readUInt32LE(4);
  if (innerLen < 8 || innerLen > 16 * 1024 * 1024) {
    // Malformed frame length; skip past magic
    return { packet: null, rest: aligned.subarray(4) };
  }
  if (aligned.length < 8 + innerLen) {
    return { packet: null, rest: aligned };
  }
  const inner = aligned.subarray(8, 8 + innerLen);
  const command = inner.readUInt16LE(0);
  const checksum = inner.readUInt16LE(2);
  const sessionId = inner.readUInt16LE(4);
  const replyId = inner.readUInt16LE(6);
  const payload = inner.subarray(8);
  return {
    packet: { command, checksum, sessionId, replyId, payload },
    rest: aligned.subarray(8 + innerLen),
  };
}

export function makeZkCommKey(key: number, sessionId: number, ticks = 50): Buffer {
  const cleanKey = Number.isFinite(key) ? Math.trunc(key) : 0;
  let k = 0;
  for (let i = 0; i < 32; i++) {
    if ((cleanKey & (1 << i)) !== 0) {
      k = (k << 1) | 1;
    } else {
      k = k << 1;
    }
  }
  k = (k + sessionId) >>> 0;
  const b = Buffer.alloc(4);
  b.writeUInt32LE(k, 0);
  const xored = Buffer.from([
    b[0] ^ 'Z'.charCodeAt(0),
    b[1] ^ 'K'.charCodeAt(0),
    b[2] ^ 'S'.charCodeAt(0),
    b[3] ^ 'O'.charCodeAt(0),
  ]);
  const swapped = Buffer.from([xored[2], xored[3], xored[0], xored[1]]);
  const t = ticks & 0xff;
  return Buffer.from([swapped[0] ^ t, swapped[1] ^ t, t, swapped[3] ^ t]);
}

export function decodeZkTimestamp(rawTime: number): { date: string; time: string; iso: string } | null {
  let t = rawTime >>> 0;
  if (!t) return null;
  const second = t % 60;
  t = Math.floor(t / 60);
  const minute = t % 60;
  t = Math.floor(t / 60);
  const hour = t % 24;
  t = Math.floor(t / 24);
  const day = (t % 31) + 1;
  t = Math.floor(t / 31);
  const month = (t % 12) + 1;
  t = Math.floor(t / 12);
  const year = t + 2000;

  if (year < 2000 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return {
    date,
    time,
    iso: `${date} ${time}:${String(second).padStart(2, '0')}`,
  };
}

function mapZkPunchCode(code: number): RawZkAttendanceRecord['punchState'] {
  switch (code) {
    case 0:
      return 'in';
    case 1:
      return 'out';
    case 2:
      return 'break_out';
    case 3:
      return 'break_in';
    case 4:
      return 'ot_in';
    case 5:
      return 'ot_out';
    default:
      return 'unknown';
  }
}

export function decodeZkAttlogPayload(rawBuffer: Buffer): RawZkAttendanceRecord[] {
  if (!rawBuffer || rawBuffer.length < 4) return [];
  // First 4 bytes denote total byte size when sent via CMD_ATTLOG_RRQ
  const data = rawBuffer.length > 4 ? rawBuffer.subarray(4) : rawBuffer;
  const records: RawZkAttendanceRecord[] = [];

  if (data.length >= 40 && (data.length % 40 === 0 || data.length % 16 !== 0)) {
    const count = Math.floor(data.length / 40);
    for (let i = 0; i < count; i++) {
      const off = i * 40;
      const pinBytes = data.subarray(off + 2, off + 26);
      const nullIdx = pinBytes.indexOf(0);
      const pin = pinBytes
        .subarray(0, nullIdx >= 0 ? nullIdx : pinBytes.length)
        .toString('ascii')
        .trim();
      const verify = data.readUInt8(off + 26);
      const timeRaw = data.readUInt32LE(off + 27);
      const state = data.readUInt8(off + 31);
      const ts = decodeZkTimestamp(timeRaw);
      if (!pin || !ts) continue;
      records.push({
        pin,
        timestamp: ts.iso,
        date: ts.date,
        time: ts.time,
        punchState: mapZkPunchCode(state),
        verifyMode: String(verify),
      });
    }
    return records;
  }

  if (data.length >= 16 && data.length % 16 === 0) {
    const count = Math.floor(data.length / 16);
    for (let i = 0; i < count; i++) {
      const off = i * 16;
      const uid = data.readUInt16LE(off);
      const state = data.readUInt8(off + 2);
      const verify = data.readUInt8(off + 3);
      const timeRaw = data.readUInt32LE(off + 4);
      const ts = decodeZkTimestamp(timeRaw);
      if (!ts) continue;
      records.push({
        pin: String(uid),
        timestamp: ts.iso,
        date: ts.date,
        time: ts.time,
        punchState: mapZkPunchCode(state),
        verifyMode: String(verify),
      });
    }
  }
  return records;
}

export async function pullZKTecoTcpLogs(params: {
  host: string;
  port?: number;
  commKey?: number;
  timeoutMs?: number;
}): Promise<{ ok: boolean; records: RawZkAttendanceRecord[]; error?: string; latencyMs: number }> {
  const host = params.host.trim();
  const port = Math.min(65535, Math.max(1, Number(params.port) || 4370));
  const commKey = Number.isFinite(params.commKey) ? Number(params.commKey) : 0;
  const timeoutMs = Math.max(3000, Number(params.timeoutMs) || 12000);
  const startMs = Date.now();

  return new Promise(resolve => {
    const socket = net.createConnection({ host, port });
    let settled = false;
    let recvBuf: Buffer = Buffer.alloc(0);
    let sessionId = 0;
    let replyId = 0;
    let state: 'connect' | 'auth' | 'disable' | 'req_att' | 'read_chunks' | 'free' | 'enable' | 'exit' = 'connect';
    let expectedTotalBytes = 0;
    const chunks: Buffer[] = [];

    const finish = (result: { ok: boolean; records: RawZkAttendanceRecord[]; error?: string }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        socket.destroy();
      } catch {
        // ignore close error
      }
      resolve({ ...result, latencyMs: Date.now() - startMs });
    };

    const timer = setTimeout(() => {
      finish({ ok: false, records: [], error: `TCP connection timeout reaching ${host}:${port}` });
    }, timeoutMs);

    const sendCmd = (cmd: number, data: Buffer = Buffer.alloc(0)) => {
      replyId = (replyId + 1) & 0xffff;
      socket.write(encodeZkTcpPacket(cmd, sessionId, replyId, data));
    };

    socket.once('connect', () => {
      state = 'connect';
      socket.write(encodeZkTcpPacket(ZK_CMD.CONNECT, 0, 0));
    });

    socket.on('data', chunk => {
      recvBuf = Buffer.concat([recvBuf, chunk]);
      while (true) {
        const { packet, rest } = extractZkTcpPacket(recvBuf);
        recvBuf = rest;
        if (!packet) break;

        sessionId = packet.sessionId || sessionId;

        if (state === 'connect') {
          if (packet.command === ZK_CMD.ACK_UNAUTH) {
            state = 'auth';
            sendCmd(ZK_CMD.AUTH, makeZkCommKey(commKey, sessionId));
          } else if (packet.command === ZK_CMD.ACK_OK) {
            state = 'req_att';
            sendCmd(ZK_CMD.ATTLOG_RRQ);
          } else {
            finish({ ok: false, records: [], error: `Unexpected ZKTeco connect reply (${packet.command})` });
            return;
          }
          continue;
        }

        if (state === 'auth') {
          if (packet.command === ZK_CMD.ACK_OK) {
            state = 'req_att';
            sendCmd(ZK_CMD.ATTLOG_RRQ);
          } else {
            finish({ ok: false, records: [], error: 'Biometric CommKey authentication failed.' });
            return;
          }
          continue;
        }

        if (state === 'req_att') {
          if (packet.command === ZK_CMD.ACK_OK) {
            // Empty attendance buffer
            sendCmd(ZK_CMD.EXIT);
            finish({ ok: true, records: [] });
            return;
          }
          if (packet.command === ZK_CMD.DATA || packet.command === ZK_CMD.ACK_DATA) {
            const parsed = decodeZkAttlogPayload(packet.payload);
            sendCmd(ZK_CMD.FREE_DATA);
            sendCmd(ZK_CMD.EXIT);
            finish({ ok: true, records: parsed });
            return;
          }
          if (packet.command === ZK_CMD.PREPARE_DATA) {
            expectedTotalBytes = packet.payload.length >= 4 ? packet.payload.readUInt32LE(0) : 0;
            state = 'read_chunks';
            chunks.length = 0;
            if (expectedTotalBytes === 0) {
              sendCmd(ZK_CMD.EXIT);
              finish({ ok: true, records: [] });
              return;
            }
            continue;
          }
          finish({ ok: false, records: [], error: `ZKTeco device rejected log request (code ${packet.command})` });
          return;
        }

        if (state === 'read_chunks') {
          if (packet.command === ZK_CMD.DATA) {
            chunks.push(packet.payload);
            const currentTotal = chunks.reduce((s, c) => s + c.length, 0);
            if (expectedTotalBytes > 0 && currentTotal >= expectedTotalBytes) {
              const combined = Buffer.concat(chunks);
              const parsed = decodeZkAttlogPayload(combined);
              sendCmd(ZK_CMD.FREE_DATA);
              sendCmd(ZK_CMD.EXIT);
              finish({ ok: true, records: parsed });
              return;
            }
          } else if (packet.command === ZK_CMD.ACK_OK && chunks.length > 0) {
            const combined = Buffer.concat(chunks);
            const parsed = decodeZkAttlogPayload(combined);
            sendCmd(ZK_CMD.FREE_DATA);
            sendCmd(ZK_CMD.EXIT);
            finish({ ok: true, records: parsed });
            return;
          }
        }
      }
    });

    socket.once('error', err => {
      finish({ ok: false, records: [], error: err.message || `TCP error connecting to ${host}:${port}` });
    });

    socket.once('close', () => {
      if (!settled) {
        if (chunks.length > 0) {
          const parsed = decodeZkAttlogPayload(Buffer.concat(chunks));
          finish({ ok: true, records: parsed });
        } else {
          finish({ ok: false, records: [], error: 'Connection closed by biometric device before logs finished.' });
        }
      }
    });
  });
}
