import express from 'express';
import { pullZKTecoTcpLogs } from '../../src/modules/hr/zktecoProtocol';
import {
  isBlockedPrivateHost,
  isLoopbackOrMetadataHost,
  maskSecretHint,
  normalizeBaseUrl,
  safeCompareSecret,
} from '../utils/networkSecurity';

interface StoredBiometricSecret {
  credential: string;
  authType: 'none' | 'bearer' | 'api_key' | 'basic';
  headerName?: string;
  username?: string;
  updatedAt: string;
}

interface RegisteredBiometricMeta {
  id: string;
  name: string;
  serialNumber?: string;
  branchId?: string;
}

interface BufferedBiometricPunch {
  id: string;
  pin: string;
  timestamp: string;
  date: string;
  time: string;
  punchState: 'in' | 'out' | 'break_out' | 'break_in' | 'ot_in' | 'ot_out' | 'unknown';
  verifyMode?: string;
  serialNumber?: string;
  deviceId?: string;
  deviceName?: string;
  branchId?: string;
  consumed: boolean;
  receivedAt: string;
}

const biometricDeviceSecrets = new Map<string, StoredBiometricSecret>();
const registeredBiometricDevices = new Map<string, RegisteredBiometricMeta>();
const biometricPushBuffer: BufferedBiometricPunch[] = [];
const lanBridgeHeartbeats = new Map<string, number>();
const admsLastSeenBySerial = new Map<string, number>();
const recentUnknownAdmsSerials: Array<{ sn: string; at: string }> = [];

function recordUnknownAdmsSerial(sn: string) {
  const clean = String(sn || '').trim();
  if (!clean) return;
  const idx = recentUnknownAdmsSerials.findIndex(
    item => item.sn.toLowerCase() === clean.toLowerCase()
  );
  if (idx >= 0) recentUnknownAdmsSerials.splice(idx, 1);
  recentUnknownAdmsSerials.unshift({ sn: clean, at: new Date().toISOString() });
  if (recentUnknownAdmsSerials.length > 10) recentUnknownAdmsSerials.length = 10;
}

function mapBiometricPunchState(raw: unknown): BufferedBiometricPunch['punchState'] {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === '0' || s === 'in' || s === 'checkin' || s === 'check_in' || s === 'i') return 'in';
  if (s === '1' || s === 'out' || s === 'checkout' || s === 'check_out' || s === 'o') return 'out';
  if (s === '2' || s === 'break_out' || s === 'breakout') return 'break_out';
  if (s === '3' || s === 'break_in' || s === 'breakin') return 'break_in';
  if (s === '4' || s === 'ot_in') return 'ot_in';
  if (s === '5' || s === 'ot_out') return 'ot_out';
  return 'unknown';
}

function parseBiometricTimestamp(rawTs: string): { date: string; time: string; iso: string } | null {
  const clean = String(rawTs || '').trim();
  const m = clean.match(
    /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?/
  );
  if (!m) return null;
  const date = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  const time = `${m[4].padStart(2, '0')}:${m[5].padStart(2, '0')}`;
  const sec = (m[6] || '00').padStart(2, '0');
  return { date, time, iso: `${date} ${time}:${sec}` };
}

function parseRawBiometricTextLines(
  rawText: string,
  meta?: { serialNumber?: string; deviceId?: string; deviceName?: string; branchId?: string }
): BufferedBiometricPunch[] {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  const out: BufferedBiometricPunch[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (
      /^(pin|user_?id|emp|employee|code|id)\s*[,;\t]/i.test(line) &&
      !/\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(line)
    ) {
      continue;
    }
    if (/^(OPLOG|USER|FP|FACE|BIODATA|TEMPLATEV10)\b/i.test(line)) {
      continue;
    }

    if (/(?:^|\t)pin=|(?:^|\t)time=/i.test(line)) {
      const kv: Record<string, string> = {};
      for (const seg of line.split('\t')) {
        const eq = seg.indexOf('=');
        if (eq > 0) {
          kv[seg.slice(0, eq).trim().toLowerCase()] = seg.slice(eq + 1).trim();
        }
      }
      const kvPin = (kv.pin || kv.userid || kv.emp || '').trim();
      const kvTs = parseBiometricTimestamp(kv.time || kv.checktime || kv.punchtime || '');
      if (kvPin && kvTs) {
        out.push({
          id: `bio-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          pin: kvPin,
          timestamp: kvTs.iso,
          date: kvTs.date,
          time: kvTs.time,
          punchState: mapBiometricPunchState(kv.inoutstatus ?? kv.status ?? kv.state),
          verifyMode: kv.verifytype || kv.verifymode || undefined,
          serialNumber: meta?.serialNumber,
          deviceId: meta?.deviceId,
          deviceName: meta?.deviceName,
          branchId: meta?.branchId,
          consumed: false,
          receivedAt: new Date().toISOString(),
        });
      }
      continue;
    }

    const parts = line.includes('\t')
      ? line.split('\t').map(p => p.trim())
      : line.includes(',')
      ? line.split(',').map(p => p.trim().replace(/^["']|["']$/g, ''))
      : line.includes(';')
      ? line.split(';').map(p => p.trim())
      : line.split(/\s+/);
    if (parts.length < 2) continue;
    const pin = parts[0]?.trim();
    if (!pin) continue;

    let tsParsed = parseBiometricTimestamp(parts[1] || '');
    let stateIdx = 2;
    let verifyIdx = 3;
    if (
      !tsParsed &&
      parts.length >= 3 &&
      /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(parts[1]) &&
      /^\d{1,2}:\d{2}/.test(parts[2])
    ) {
      tsParsed = parseBiometricTimestamp(`${parts[1]} ${parts[2]}`);
      stateIdx = 3;
      verifyIdx = 4;
    }
    if (!tsParsed) {
      for (let c = 1; c < parts.length; c++) {
        const direct = parseBiometricTimestamp(parts[c]);
        if (direct) {
          tsParsed = direct;
          stateIdx = c + 1;
          verifyIdx = c + 2;
          break;
        }
        if (
          c + 1 < parts.length &&
          /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(parts[c]) &&
          /^\d{1,2}:\d{2}/.test(parts[c + 1])
        ) {
          tsParsed = parseBiometricTimestamp(`${parts[c]} ${parts[c + 1]}`);
          stateIdx = c + 2;
          verifyIdx = c + 3;
          break;
        }
      }
    }
    if (!tsParsed) continue;

    out.push({
      id: `bio-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      pin,
      timestamp: tsParsed.iso,
      date: tsParsed.date,
      time: tsParsed.time,
      punchState: mapBiometricPunchState(parts[stateIdx]),
      verifyMode: parts[verifyIdx] || undefined,
      serialNumber: meta?.serialNumber,
      deviceId: meta?.deviceId,
      deviceName: meta?.deviceName,
      branchId: meta?.branchId,
      consumed: false,
      receivedAt: new Date().toISOString(),
    });
  }
  return out;
}

function normalizeJsonBiometricPayload(
  payload: unknown,
  meta?: { serialNumber?: string; deviceId?: string; deviceName?: string; branchId?: string }
): BufferedBiometricPunch[] {
  let items: unknown[] = [];
  if (Array.isArray(payload)) {
    items = payload;
  } else if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const arr =
      obj.data ??
      obj.records ??
      obj.logs ??
      obj.punches ??
      obj.results ??
      obj.transactions ??
      (obj.AcsEvent && typeof obj.AcsEvent === 'object'
        ? (obj.AcsEvent as Record<string, unknown>).InfoList
        : undefined) ??
      (obj.AccessControlEvent && typeof obj.AccessControlEvent === 'object'
        ? (obj.AccessControlEvent as Record<string, unknown>).InfoList
        : undefined);
    if (Array.isArray(arr)) {
      items = arr;
    } else if (obj.pin || obj.emp_code || obj.employeeCode || obj.userId || obj.employeeNoString) {
      items = [obj];
    }
  }

  const out: BufferedBiometricPunch[] = [];
  for (let i = 0; i < items.length; i++) {
    const rec = items[i];
    if (!rec || typeof rec !== 'object') continue;
    const r = rec as Record<string, unknown>;
    const pin = String(
      r.pin ??
        r.emp_code ??
        r.employeeCode ??
        r.biometricUserId ??
        r.userId ??
        r.user_id ??
        r.employeeNoString ??
        r.badgeNumber ??
        ''
    ).trim();
    const rawTs = String(
      r.timestamp ??
        r.punch_time ??
        r.punchTime ??
        r.attTime ??
        r.time ??
        r.checkTime ??
        (r.date && r.hour ? `${r.date} ${r.hour}` : '')
    ).trim();
    if (!pin || !rawTs) continue;

    const tsParsed = parseBiometricTimestamp(rawTs);
    if (!tsParsed) continue;

    out.push({
      id: `bio-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      pin,
      timestamp: tsParsed.iso,
      date: tsParsed.date,
      time: tsParsed.time,
      punchState: mapBiometricPunchState(
        r.punchState ?? r.punch_state ?? r.state ?? r.status ?? r.attendanceStatus
      ),
      verifyMode:
        typeof (r.verifyMode ?? r.verify_type ?? r.verifyType) === 'string'
          ? String(r.verifyMode ?? r.verify_type ?? r.verifyType)
          : undefined,
      serialNumber:
        String(r.serialNumber ?? r.terminal_sn ?? r.sn ?? meta?.serialNumber ?? '').trim() ||
        undefined,
      deviceId: meta?.deviceId,
      deviceName: meta?.deviceName,
      branchId: meta?.branchId,
      consumed: false,
      receivedAt: new Date().toISOString(),
    });
  }
  return out;
}

function findRegisteredBiometricDevice(
  sn?: string,
  deviceId?: string
): RegisteredBiometricMeta | undefined {
  if (deviceId && registeredBiometricDevices.has(deviceId)) {
    return registeredBiometricDevices.get(deviceId);
  }
  if (sn) {
    const target = sn.trim().toLowerCase();
    for (const dev of registeredBiometricDevices.values()) {
      if (dev.serialNumber && dev.serialNumber.trim().toLowerCase() === target) {
        return dev;
      }
    }
  }
  return undefined;
}

function buildBiometricAuthHeaders(
  authType: unknown,
  credential: string,
  headerName?: string,
  username?: string
): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json, text/plain' };
  if (authType === 'none' || !credential) return headers;
  if (authType === 'api_key') {
    headers[headerName?.trim() || 'X-API-Key'] = credential;
  } else if (authType === 'basic') {
    const token = Buffer.from(`${username || 'admin'}:${credential}`, 'utf8').toString('base64');
    headers['Authorization'] = `Basic ${token}`;
  } else {
    headers[headerName?.trim() || 'Authorization'] = `Bearer ${credential}`;
  }
  return headers;
}

function parseHostAndPort(raw: string, fallbackPort: number): { host: string; port: number } {
  const cleaned = raw.replace(/^https?:\/\//i, '').split('/')[0].trim();
  const colonIdx = cleaned.lastIndexOf(':');
  if (colonIdx > 0 && /^\d+$/.test(cleaned.slice(colonIdx + 1))) {
    const parsedPort = Number(cleaned.slice(colonIdx + 1));
    return {
      host: cleaned.slice(0, colonIdx).trim(),
      port: parsedPort >= 1 && parsedPort <= 65535 ? parsedPort : fallbackPort,
    };
  }
  return { host: cleaned, port: fallbackPort };
}

export function registerBiometricRoutes(app: express.Express) {
  const handleAdmsGetCdata = (req: express.Request, res: express.Response) => {
    const sn = String(req.query.SN || req.query.sn || '').trim();
    const matched = findRegisteredBiometricDevice(sn);
    if (!sn) {
      return res.status(400).type('text/plain').send('ERROR: Missing SN');
    }
    if (registeredBiometricDevices.size > 0 && !matched) {
      recordUnknownAdmsSerial(sn);
      return res.status(403).type('text/plain').send('ERROR: Unregistered SN');
    }
    admsLastSeenBySerial.set(sn.toLowerCase(), Date.now());
    res.type('text/plain').send(
      [
        `GET OPTION FROM: ${sn}`,
        'ATTLOGStamp=0',
        'OPERLOGStamp=0',
        'ATTPHOTOStamp=0',
        'ErrorDelay=30',
        'Delay=10',
        'TransTimes=00:00;14:05',
        'TransInterval=1',
        'TransFlag=TransData AttLog',
        'Realtime=1',
        'Encrypt=0',
        'OK',
      ].join('\n')
    );
  };

  const handleAdmsPostCdata = (req: express.Request, res: express.Response) => {
    const sn = String(req.query.SN || req.query.sn || '').trim();
    const expectedSecret = (process.env.BIOMETRIC_PUSH_SECRET || '').trim();
    if (expectedSecret) {
      const supplied = String(req.headers['x-biometric-key'] || req.query.token || '').trim();
      if (!supplied || !safeCompareSecret(supplied, expectedSecret)) {
        return res.status(401).type('text/plain').send('ERROR: Unauthorized');
      }
    }
    const matched = findRegisteredBiometricDevice(sn);
    if (registeredBiometricDevices.size > 0 && sn && !matched) {
      recordUnknownAdmsSerial(sn);
      return res.status(403).type('text/plain').send('ERROR: Unregistered device serial');
    }
    if (sn) admsLastSeenBySerial.set(sn.toLowerCase(), Date.now());

    const table = String(req.query.table || '').trim().toUpperCase();
    if (table && table !== 'ATTLOG' && table !== 'RTLOG') {
      return res.type('text/plain').send('OK');
    }

    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || '');
    const parsed = parseRawBiometricTextLines(rawBody, {
      serialNumber: sn || matched?.serialNumber,
      deviceId: matched?.id,
      deviceName: matched?.name || (sn ? `ADMS (${sn})` : 'ADMS Push'),
      branchId: matched?.branchId,
    });

    if (parsed.length > 0) {
      biometricPushBuffer.push(...parsed);
      if (biometricPushBuffer.length > 2000) {
        biometricPushBuffer.splice(0, biometricPushBuffer.length - 2000);
      }
    }
    res.type('text/plain').send(`OK: ${parsed.length}`);
  };

  app.get('/api/biometric/iclock/cdata', handleAdmsGetCdata);
  app.get('/iclock/cdata', handleAdmsGetCdata);
  app.post('/api/biometric/iclock/cdata', express.text({ type: '*/*', limit: '4mb' }), handleAdmsPostCdata);
  app.post('/iclock/cdata', express.text({ type: '*/*', limit: '4mb' }), handleAdmsPostCdata);
  app.post('/api/biometric/iclock/rtdata', express.text({ type: '*/*', limit: '4mb' }), handleAdmsPostCdata);
  app.post('/iclock/rtdata', express.text({ type: '*/*', limit: '4mb' }), handleAdmsPostCdata);
  app.get(
    ['/api/biometric/iclock/getrequest', '/iclock/getrequest', '/api/biometric/iclock/ping', '/iclock/ping'],
    (req, res) => {
      const sn = String(req.query.SN || req.query.sn || '').trim();
      if (sn) {
        const matched = findRegisteredBiometricDevice(sn);
        if (matched || registeredBiometricDevices.size === 0) {
          admsLastSeenBySerial.set(sn.toLowerCase(), Date.now());
        } else {
          recordUnknownAdmsSerial(sn);
        }
      }
      res.type('text/plain').send('OK');
    }
  );
  app.post(['/api/biometric/iclock/registry', '/iclock/registry'], (req, res) => {
    const sn = String(req.query.SN || req.query.sn || '').trim();
    if (sn) {
      const matched = findRegisteredBiometricDevice(sn);
      if (matched || registeredBiometricDevices.size === 0) {
        admsLastSeenBySerial.set(sn.toLowerCase(), Date.now());
      } else {
        recordUnknownAdmsSerial(sn);
      }
    }
    res.type('text/plain').send('RegistryCode=ERPCLOUD');
  });
  app.post(['/api/biometric/iclock/push', '/iclock/push'], (_req, res) => {
    res
      .type('text/plain')
      .send(
        'ServerVersion=2.4.1\nServerName=ADMS\nPushVersion=2.4.1\nErrorDelay=30\nRequestDelay=10\nTransTimes=00:00;14:05\nTransInterval=1\nTransTables=User\tTransaction\nRealtime=1\nSessionID=1\nOK'
      );
  });
  app.post(['/api/biometric/iclock/devicecmd', '/iclock/devicecmd'], (_req, res) => {
    res.type('text/plain').send('OK');
  });

  app.post('/api/biometric/webhook', (req, res) => {
    const expectedSecret = (process.env.BIOMETRIC_PUSH_SECRET || '').trim();
    if (expectedSecret) {
      const authHeader = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
      const supplied = String(
        req.headers['x-biometric-key'] || authHeader || req.query.token || ''
      ).trim();
      if (!supplied || !safeCompareSecret(supplied, expectedSecret)) {
        return res.status(401).json({ ok: false, error: 'Unauthorized biometric webhook call.' });
      }
    }

    const bodyObj = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const sn = String(req.query.sn || bodyObj.serialNumber || '').trim();
    const deviceId = String(req.query.deviceId || bodyObj.deviceId || '').trim();
    const matched = findRegisteredBiometricDevice(sn, deviceId);

    const nowMs = Date.now();
    if (matched?.id) lanBridgeHeartbeats.set(matched.id, nowMs);
    if (deviceId) lanBridgeHeartbeats.set(deviceId, nowMs);
    if (sn) lanBridgeHeartbeats.set(sn.toLowerCase(), nowMs);

    const meta = {
      serialNumber: sn || matched?.serialNumber,
      deviceId: matched?.id || deviceId || undefined,
      deviceName: matched?.name || (sn ? `Webhook (${sn})` : 'Biometric Webhook'),
      branchId: matched?.branchId,
    };

    const parsed =
      typeof req.body === 'string'
        ? parseRawBiometricTextLines(req.body, meta)
        : normalizeJsonBiometricPayload(req.body, meta);

    if (parsed.length > 0) {
      biometricPushBuffer.push(...parsed);
      if (biometricPushBuffer.length > 2000) {
        biometricPushBuffer.splice(0, biometricPushBuffer.length - 2000);
      }
    }

    return res.json({
      ok: true,
      accepted: parsed.length,
      heartbeat: bodyObj.heartbeat === true && parsed.length === 0,
    });
  });

  app.get('/api/hr/biometric/status', (req, res) => {
    const secretHints: Record<string, { hasCredential: boolean; maskedHint: string }> = {};
    for (const [devId, info] of biometricDeviceSecrets.entries()) {
      secretHints[devId] = {
        hasCredential: Boolean(info.credential),
        maskedHint: info.credential ? maskSecretHint(info.credential) : '',
      };
    }
    const baseAppUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    const reqOrigin = req.get('host')
      ? `${req.protocol}://${req.get('host')}`
      : 'https://your-erp-domain';
    const originUrl = baseAppUrl && baseAppUrl !== 'MY_APP_URL' ? baseAppUrl : reqOrigin;
    let admsDomainHost = '';
    let admsDomainPort = 443;
    try {
      const parsedOrigin = new URL(originUrl);
      admsDomainHost = parsedOrigin.hostname;
      admsDomainPort = parsedOrigin.port
        ? Number(parsedOrigin.port)
        : parsedOrigin.protocol === 'https:'
        ? 443
        : 80;
    } catch {
      admsDomainHost = req.get('host') || '';
    }

    const nowMs = Date.now();
    const lanBridgeActiveDeviceIds: string[] = [];
    for (const [key, ts] of lanBridgeHeartbeats.entries()) {
      if (nowMs - ts < 15 * 60 * 1000) lanBridgeActiveDeviceIds.push(key);
    }
    const admsConnectedSerials: string[] = [];
    for (const [snKey, ts] of admsLastSeenBySerial.entries()) {
      if (nowMs - ts < 15 * 60 * 1000) admsConnectedSerials.push(snKey);
    }

    const pendingPushCount = biometricPushBuffer.filter(p => !p.consumed).length;
    return res.json({
      ok: true,
      hasPushSecretEnv: Boolean((process.env.BIOMETRIC_PUSH_SECRET || '').trim()),
      admsPushUrl: `${originUrl}/iclock/cdata`,
      admsDomainHost,
      admsDomainPort,
      webhookPushUrl: `${originUrl}/api/biometric/webhook`,
      pendingPushCount,
      secretHints,
      lanBridgeActiveDeviceIds,
      admsConnectedSerials,
      recentUnknownAdmsSerials: recentUnknownAdmsSerials.filter(item => {
        const snLower = item.sn.toLowerCase();
        for (const reg of registeredBiometricDevices.values()) {
          if (reg.serialNumber?.trim().toLowerCase() === snLower) return false;
        }
        return true;
      }),
    });
  });

  app.post('/api/hr/biometric/register-devices', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const devicesRaw = Array.isArray(body.devices) ? body.devices : [];
    const savedSecrets: Record<string, { hasCredential: boolean; maskedHint: string }> = {};

    for (const item of devicesRaw) {
      if (!item || typeof item !== 'object') continue;
      const d = item as Record<string, unknown>;
      const id = String(d.id || '').trim();
      const name = String(d.name || 'Biometric Device').trim();
      if (!id) continue;

      registeredBiometricDevices.set(id, {
        id,
        name,
        serialNumber: typeof d.serialNumber === 'string' ? d.serialNumber.trim() : undefined,
        branchId: typeof d.branchId === 'string' ? d.branchId.trim() : undefined,
      });

      if (typeof d.credential === 'string' && d.credential.trim()) {
        const cred = d.credential.trim();
        const authType =
          d.authType === 'none' || d.authType === 'api_key' || d.authType === 'basic'
            ? d.authType
            : 'bearer';
        biometricDeviceSecrets.set(id, {
          credential: cred,
          authType,
          headerName: typeof d.authHeaderName === 'string' ? d.authHeaderName.trim() : undefined,
          username: typeof d.username === 'string' ? d.username.trim() : undefined,
          updatedAt: new Date().toISOString(),
        });
      }

      const stored = biometricDeviceSecrets.get(id);
      savedSecrets[id] = {
        hasCredential: Boolean(stored?.credential),
        maskedHint: stored?.credential ? maskSecretHint(stored.credential) : '',
      };
    }

    return res.json({ ok: true, savedSecrets });
  });

  app.delete('/api/hr/biometric/device-secret/:deviceId', (req, res) => {
    const devId = String(req.params.deviceId || '').trim();
    biometricDeviceSecrets.delete(devId);
    registeredBiometricDevices.delete(devId);
    return res.json({ ok: true });
  });

  app.post('/api/hr/biometric/test-connection', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const devId = String(body.id || '').trim();
    const protocol = String(body.protocol || 'rest_api');
    const hostOrUrl = String(body.hostOrUrl || '').trim();
    const serialNumber = String(body.serialNumber || '').trim();
    const port = Math.min(65535, Math.max(1, Number(body.port) || 4370));
    const authType = String(body.authType || 'bearer');
    const authHeaderName =
      typeof body.authHeaderName === 'string' ? body.authHeaderName.trim() : undefined;
    const username = typeof body.username === 'string' ? body.username.trim() : undefined;

    const stored = devId ? biometricDeviceSecrets.get(devId) : undefined;
    const suppliedCred = typeof body.credential === 'string' ? body.credential.trim() : '';
    const effectiveCred = suppliedCred || stored?.credential || '';

    if (devId && suppliedCred) {
      biometricDeviceSecrets.set(devId, {
        credential: suppliedCred,
        authType:
          authType === 'none' || authType === 'api_key' || authType === 'basic'
            ? authType
            : 'bearer',
        headerName: authHeaderName,
        username,
        updatedAt: new Date().toISOString(),
      });
    }

    if (protocol === 'adms_push') {
      if (!serialNumber) {
        return res.status(400).json({
          ok: false,
          error: 'Device Serial Number (SN) is required for ADMS Cloud Push mode.',
        });
      }
      if (devId) {
        registeredBiometricDevices.set(devId, {
          id: devId,
          name: String(body.name || `ADMS (${serialNumber})`),
          serialNumber,
          branchId: typeof body.branchId === 'string' ? body.branchId : undefined,
        });
      }
      const bufferedForSn = biometricPushBuffer.filter(
        p => !p.consumed && p.serialNumber?.toLowerCase() === serialNumber.toLowerCase()
      ).length;
      return res.json({
        ok: true,
        latencyMs: 1,
        message: `ADMS listener ready for serial ${serialNumber} (${bufferedForSn} queued punches).`,
      });
    }

    if (protocol === 'zkteco_tcp') {
      if (!hostOrUrl) {
        return res.status(400).json({ ok: false, error: 'عنوان الـ IP مطلوب لاختبار الاتصال.' });
      }
      const parsedHp = parseHostAndPort(hostOrUrl, port);
      const cleanHost = parsedHp.host;
      const resolvedPort = parsedHp.port;
      if (isLoopbackOrMetadataHost(cleanHost)) {
        return res.status(400).json({
          ok: false,
          error: 'عنوان الـ IP غير صالح لهذا الاتصال.',
        });
      }

      const isPrivateLan = isBlockedPrivateHost(cleanHost);
      const commKeyNum = Number(effectiveCred);
      const tcpRes = await pullZKTecoTcpLogs({
        host: cleanHost,
        port: resolvedPort,
        commKey: Number.isFinite(commKeyNum) ? commKeyNum : 0,
        timeoutMs: isPrivateLan ? 4000 : 7000,
      });

      if (!tcpRes.ok) {
        return res.status(502).json({
          ok: false,
          latencyMs: tcpRes.latencyMs,
          error: isPrivateLan
            ? `تعذر الوصول إلى ${cleanHost}:${resolvedPort}. إذا كان النظام يعمل من السحابة استخدم Public IP مع فتح المنفذ ${resolvedPort} بالراوتر، أو شغّل السيرفر من داخل شبكة الشركة.`
            : tcpRes.error || `تعذر الاتصال بـ ${cleanHost}:${resolvedPort}`,
        });
      }
      return res.json({
        ok: true,
        latencyMs: tcpRes.latencyMs,
        message: `تم الاتصال بنجاح بـ ${cleanHost}:${resolvedPort} (${tcpRes.records.length} حركة مسجلة، ${tcpRes.latencyMs}ms).`,
      });
    }

    if (!hostOrUrl) {
      return res.status(400).json({ ok: false, error: 'Device IP / API URL is required.' });
    }
    let testTargetUrl = hostOrUrl;
    if (protocol === 'hikvision_isapi' && !/\/ISAPI\//i.test(hostOrUrl)) {
      const withScheme = /^https?:\/\//i.test(hostOrUrl) ? hostOrUrl : `http://${hostOrUrl}`;
      testTargetUrl = `${withScheme.replace(/\/+$/, '')}/ISAPI/System/status`;
    }
    const norm = normalizeBaseUrl(testTargetUrl, testTargetUrl);
    if (!norm.ok) {
      return res.status(400).json({ ok: false, error: norm.error });
    }

    const startMs = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const headers = buildBiometricAuthHeaders(authType, effectiveCred, authHeaderName, username);
      const upstream = await fetch(norm.url, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
      const latencyMs = Date.now() - startMs;
      if (!upstream.ok) {
        return res.status(upstream.status).json({
          ok: false,
          latencyMs,
          error: `Endpoint returned HTTP ${upstream.status}`,
        });
      }
      return res.json({
        ok: true,
        latencyMs,
        message: `Connected successfully (HTTP ${upstream.status}, ${latencyMs}ms).`,
      });
    } catch (err) {
      return res.status(502).json({
        ok: false,
        latencyMs: Date.now() - startMs,
        error: err instanceof Error ? err.message : 'Network error reaching biometric API.',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/hr/biometric/pull-logs', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const devicesRaw = Array.isArray(body.devices) ? body.devices : [];
    const fromDate = typeof body.fromDate === 'string' ? body.fromDate.trim() : '';
    const toDate = typeof body.toDate === 'string' ? body.toDate.trim() : '';

    if (devicesRaw.length === 0) {
      return res.status(400).json({ ok: false, error: 'No biometric devices provided for sync.' });
    }

    const pulledPunches: BufferedBiometricPunch[] = [];
    const deviceResults: Array<{
      deviceId: string;
      deviceName: string;
      ok: boolean;
      punchesCount: number;
      error?: string;
    }> = [];

    for (const rawDev of devicesRaw) {
      if (!rawDev || typeof rawDev !== 'object') continue;
      const d = rawDev as Record<string, unknown>;
      const id = String(d.id || '').trim();
      const name = String(d.name || 'Biometric Device').trim();
      const protocol = String(d.protocol || 'rest_api');
      const serialNumber = typeof d.serialNumber === 'string' ? d.serialNumber.trim() : '';
      const port = Math.min(65535, Math.max(1, Number(d.port) || 4370));
      const hostOrUrl = typeof d.hostOrUrl === 'string' ? d.hostOrUrl.trim() : '';
      const branchId = typeof d.branchId === 'string' ? d.branchId.trim() : undefined;
      const authType = String(d.authType || 'bearer');
      const authHeaderName =
        typeof d.authHeaderName === 'string' ? d.authHeaderName.trim() : undefined;
      const username = typeof d.username === 'string' ? d.username.trim() : undefined;

      if (id) {
        registeredBiometricDevices.set(id, {
          id,
          name,
          serialNumber: serialNumber || undefined,
          branchId,
        });
      }

      const suppliedCred = typeof d.credential === 'string' ? d.credential.trim() : '';
      if (id && suppliedCred) {
        biometricDeviceSecrets.set(id, {
          credential: suppliedCred,
          authType:
            authType === 'none' || authType === 'api_key' || authType === 'basic'
              ? authType
              : 'bearer',
          headerName: authHeaderName,
          username,
          updatedAt: new Date().toISOString(),
        });
      }

      const stored = id ? biometricDeviceSecrets.get(id) : undefined;
      const effectiveCred = suppliedCred || stored?.credential || '';

      let deviceCount = 0;

      for (const bp of biometricPushBuffer) {
        if (bp.consumed) continue;
        const matchesId = bp.deviceId && bp.deviceId === id;
        const matchesSn =
          bp.serialNumber && serialNumber && bp.serialNumber.toLowerCase() === serialNumber.toLowerCase();
        if (!matchesId && !matchesSn) continue;
        if (fromDate && bp.date < fromDate) continue;
        if (toDate && bp.date > toDate) continue;

        bp.consumed = true;
        pulledPunches.push({
          ...bp,
          deviceId: id || bp.deviceId,
          deviceName: name || bp.deviceName,
          branchId: branchId || bp.branchId,
        });
        deviceCount += 1;
      }

      if (protocol === 'adms_push') {
        deviceResults.push({
          deviceId: id,
          deviceName: name,
          ok: true,
          punchesCount: deviceCount,
        });
        continue;
      }

      if (protocol === 'zkteco_tcp') {
        if (!hostOrUrl) {
          deviceResults.push({
            deviceId: id,
            deviceName: name,
            ok: deviceCount > 0,
            punchesCount: deviceCount,
            error: deviceCount === 0 ? 'عنوان الـ IP مطلوب لسحب البصمة.' : undefined,
          });
          continue;
        }
        const { host: cleanHost, port: resolvedPort } = parseHostAndPort(hostOrUrl, port);

        if (isLoopbackOrMetadataHost(cleanHost)) {
          deviceResults.push({
            deviceId: id,
            deviceName: name,
            ok: deviceCount > 0,
            punchesCount: deviceCount,
            error: deviceCount === 0 ? 'عنوان الـ IP غير صالح.' : undefined,
          });
          continue;
        }

        const isPrivateLan = isBlockedPrivateHost(cleanHost);
        const commKeyNum = Number(effectiveCred);
        const tcpRes = await pullZKTecoTcpLogs({
          host: cleanHost,
          port: resolvedPort,
          commKey: Number.isFinite(commKeyNum) ? commKeyNum : 0,
          timeoutMs: isPrivateLan ? 4000 : 12000,
        });

        if (!tcpRes.ok) {
          deviceResults.push({
            deviceId: id,
            deviceName: name,
            ok: deviceCount > 0,
            punchesCount: deviceCount,
            error: isPrivateLan
              ? `تعذر الوصول إلى ${cleanHost}:${resolvedPort}. عند التشغيل من السحابة استخدم Public IP مع فتح المنفذ ${resolvedPort} بالراوتر، أو شغّل النظام داخل شبكة الشركة.`
              : tcpRes.error || `تعذر الاتصال بـ ${cleanHost}:${resolvedPort}`,
          });
          continue;
        }

        const filteredTcp = tcpRes.records
          .filter(rec => {
            if (fromDate && rec.date < fromDate) return false;
            if (toDate && rec.date > toDate) return false;
            return true;
          })
          .map((rec, idx): BufferedBiometricPunch => ({
            id: `tcp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            pin: rec.pin,
            timestamp: rec.timestamp,
            date: rec.date,
            time: rec.time,
            punchState: rec.punchState,
            verifyMode: rec.verifyMode,
            serialNumber: serialNumber || undefined,
            deviceId: id || undefined,
            deviceName: name,
            branchId,
            consumed: true,
            receivedAt: new Date().toISOString(),
          }));

        pulledPunches.push(...filteredTcp);
        deviceCount += filteredTcp.length;
        deviceResults.push({
          deviceId: id,
          deviceName: name,
          ok: true,
          punchesCount: deviceCount,
        });
        continue;
      }

      if (!hostOrUrl) {
        deviceResults.push({
          deviceId: id,
          deviceName: name,
          ok: false,
          punchesCount: deviceCount,
          error: 'IP / API URL is required for pull.',
        });
        continue;
      }

      let resolvedUrl = hostOrUrl;
      let isHikvisionAutoPost = false;
      if (protocol === 'hikvision_isapi' && !/\/ISAPI\//i.test(hostOrUrl)) {
        const withScheme = /^https?:\/\//i.test(hostOrUrl) ? hostOrUrl : `http://${hostOrUrl}`;
        resolvedUrl = `${withScheme.replace(/\/+$/, '')}/ISAPI/AccessControl/AcsEvent?format=json`;
        isHikvisionAutoPost = true;
      } else {
        if (!/^https?:\/\//i.test(resolvedUrl)) {
          resolvedUrl = `http://${resolvedUrl}`;
        }
        if (fromDate) {
          resolvedUrl = resolvedUrl.replace(
            /\{\{\s*fromDate\s*\}\}|\{\s*fromDate\s*\}/gi,
            encodeURIComponent(fromDate)
          );
        }
        if (toDate) {
          resolvedUrl = resolvedUrl.replace(
            /\{\{\s*toDate\s*\}\}|\{\s*toDate\s*\}/gi,
            encodeURIComponent(toDate)
          );
        }
      }
      const norm = normalizeBaseUrl(resolvedUrl, resolvedUrl);
      if (!norm.ok) {
        deviceResults.push({
          deviceId: id,
          deviceName: name,
          ok: deviceCount > 0,
          punchesCount: deviceCount,
          error: deviceCount > 0 ? undefined : norm.error,
        });
        continue;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const headers = buildBiometricAuthHeaders(authType, effectiveCred, authHeaderName, username);
        let fetchOpts: RequestInit = {
          method: 'GET',
          headers,
          signal: controller.signal,
        };
        if (isHikvisionAutoPost || /AcsEvent/i.test(norm.url)) {
          headers['Content-Type'] = 'application/json';
          const cond: Record<string, unknown> = {
            searchID: '1',
            searchResultPosition: 0,
            maxResults: 500,
            major: 5,
            minor: 0,
          };
          if (fromDate) cond.startTime = `${fromDate}T00:00:00+02:00`;
          if (toDate) cond.endTime = `${toDate}T23:59:59+02:00`;
          fetchOpts = {
            method: 'POST',
            headers,
            body: JSON.stringify({ AcsEventCond: cond }),
            signal: controller.signal,
          };
        }
        const resp = await fetch(norm.url, fetchOpts);
        const rawText = await resp.text();
        if (!resp.ok) {
          deviceResults.push({
            deviceId: id,
            deviceName: name,
            ok: false,
            punchesCount: deviceCount,
            error: `HTTP ${resp.status}: ${rawText.slice(0, 120)}`,
          });
          continue;
        }

        const meta = {
          deviceId: id,
          deviceName: name,
          serialNumber: serialNumber || undefined,
          branchId,
        };
        let parsed: BufferedBiometricPunch[] = [];
        try {
          const jsonParsed = JSON.parse(rawText);
          parsed = normalizeJsonBiometricPayload(jsonParsed, meta);
        } catch {
          parsed = parseRawBiometricTextLines(rawText, meta);
        }

        const filtered = parsed.filter(p => {
          if (fromDate && p.date < fromDate) return false;
          if (toDate && p.date > toDate) return false;
          return true;
        });

        pulledPunches.push(...filtered);
        deviceCount += filtered.length;
        deviceResults.push({
          deviceId: id,
          deviceName: name,
          ok: true,
          punchesCount: deviceCount,
        });
      } catch (err) {
        deviceResults.push({
          deviceId: id,
          deviceName: name,
          ok: false,
          punchesCount: deviceCount,
          error: err instanceof Error ? err.message : 'Network error pulling biometric logs.',
        });
      } finally {
        clearTimeout(timer);
      }
    }

    return res.json({
      ok: true,
      punches: pulledPunches,
      deviceResults,
      pulledAt: new Date().toISOString(),
    });
  });
}
