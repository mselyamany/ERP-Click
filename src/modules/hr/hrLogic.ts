import {
  AttendanceRecord,
  BiometricDeviceConfig,
  BiometricPunchEvent,
  BiometricSyncSettings,
  Employee,
  HrCategory,
  HrDepartment,
  WorkShift
} from './types';

export interface LeaveTypeMeta {
  key: string;
  ar: string;
  en: string;
  defaultBalance: number;
  hasBalance: boolean;
  isCustom?: boolean;
}

export const STANDARD_LEAVE_TYPES: LeaveTypeMeta[] = [
  { key: 'annual', ar: 'إجازة سنوية', en: 'Annual Leave', defaultBalance: 21, hasBalance: true },
  { key: 'sick', ar: 'إجازة مرضية', en: 'Sick Leave', defaultBalance: 14, hasBalance: true },
  { key: 'casual', ar: 'إجازة عارضة', en: 'Casual Leave', defaultBalance: 7, hasBalance: true },
  { key: 'emergency', ar: 'إجازة طارئة', en: 'Emergency Leave', defaultBalance: 5, hasBalance: true },
  { key: 'unpaid', ar: 'إجازة بدون راتب', en: 'Unpaid Leave', defaultBalance: 0, hasBalance: false }
];

export function getLeaveTypeOptions(hrCategories: HrCategory[]): LeaveTypeMeta[] {
  const customLeaveCats = hrCategories
    .filter(c => c.scope === 'leave' && c.isActive)
    .map(c => ({
      key: c.id,
      ar: c.nameAr,
      en: c.nameEn || c.nameAr,
      defaultBalance: 0,
      hasBalance: true,
      isCustom: true
    }));
  return [...STANDARD_LEAVE_TYPES, ...customLeaveCats];
}

export function getLeaveTypeLabel(
  typeKey: string,
  hrCategories: HrCategory[],
  isAr: boolean
): string {
  const std = STANDARD_LEAVE_TYPES.find(t => t.key === typeKey);
  if (std) return isAr ? std.ar : std.en;
  const cat = hrCategories.find(c => c.id === typeKey);
  if (cat) return isAr ? cat.nameAr : cat.nameEn || cat.nameAr;
  return typeKey || (isAr ? 'إجازة' : 'Leave');
}

export function getEmployeeLeaveBalances(
  emp: Pick<Employee, 'annualLeaveBalance' | 'leaveBalances'> | null | undefined,
  hrCategories: HrCategory[] = []
): Record<string, number> {
  const base: Record<string, number> = {};
  for (const item of getLeaveTypeOptions(hrCategories)) {
    if (!item.hasBalance) continue;
    if (emp?.leaveBalances && typeof emp.leaveBalances[item.key] === 'number') {
      base[item.key] = Math.max(0, emp.leaveBalances[item.key]);
    } else if (item.key === 'annual' && typeof emp?.annualLeaveBalance === 'number') {
      base[item.key] = Math.max(0, emp.annualLeaveBalance);
    } else {
      base[item.key] = item.defaultBalance;
    }
  }
  if (emp?.leaveBalances) {
    for (const [k, v] of Object.entries(emp.leaveBalances)) {
      if (typeof v === 'number' && base[k] === undefined) {
        base[k] = Math.max(0, v);
      }
    }
  }
  return base;
}

export function generateNextBiometricPin(
  employees: Pick<Employee, 'id' | 'biometricUserId'>[],
  excludeEmployeeId?: string
): string {
  const usedPins = new Set<string>();
  let maxNumeric = 100;
  for (const emp of employees) {
    if (excludeEmployeeId && emp.id === excludeEmployeeId) continue;
    const raw = (emp.biometricUserId || '').trim();
    if (!raw) continue;
    usedPins.add(raw);
    if (/^\d+$/.test(raw)) {
      const n = Number(raw);
      if (Number.isFinite(n) && n > maxNumeric && n < 999999999) {
        maxNumeric = n;
      }
    }
  }
  let candidate = maxNumeric + 1;
  while (usedPins.has(String(candidate))) {
    candidate += 1;
  }
  return String(candidate);
}

export function resolveEmployeeShiftTimes(
  emp: Pick<Employee, 'customShift' | 'shiftId' | 'shiftStart' | 'shiftEnd' | 'shiftName' | 'departmentId' | 'department'>,
  hrDepartments: HrDepartment[],
  hrShifts: WorkShift[] = []
): { shiftStart: string; shiftEnd: string; shiftName?: string; graceMinutes?: number } {
  const deptObj = hrDepartments.find(
    d => d.id === emp.departmentId || d.nameAr === emp.department
  );
  if (emp.customShift) {
    return {
      shiftStart: emp.shiftStart || deptObj?.defaultShiftStart || '09:00',
      shiftEnd: emp.shiftEnd || deptObj?.defaultShiftEnd || '17:00',
      shiftName: emp.shiftName
    };
  }
  if (emp.shiftId) {
    const matchedShift = hrShifts.find(s => s.id === emp.shiftId);
    if (matchedShift) {
      return {
        shiftStart: matchedShift.startTime,
        shiftEnd: matchedShift.endTime,
        shiftName: matchedShift.nameAr,
        graceMinutes: matchedShift.graceMinutes
      };
    }
  }
  return {
    shiftStart: emp.shiftStart || deptObj?.defaultShiftStart || '09:00',
    shiftEnd: emp.shiftEnd || deptObj?.defaultShiftEnd || '17:00',
    shiftName: emp.shiftName
  };
}

export function calculateAttendanceStats(employees: Employee[]) {
  const active = employees.filter(e => e.isActive);
  const present = active.filter(e => e.todayStatus === 'present').length;
  const remote = active.filter(e => e.todayStatus === 'remote').length;
  const leave = active.filter(e => e.todayStatus === 'leave').length;
  const absent = active.filter(e => e.todayStatus === 'absent').length;

  return {
    total: active.length,
    present,
    remote,
    leave,
    absent,
    attendanceRate: active.length > 0 ? Math.round(((present + remote) / active.length) * 100) : 0
  };
}

export function groupEmployeesByDepartment(employees: Employee[]): Record<string, Employee[]> {
  return employees.reduce((acc, emp) => {
    const key = emp.department || '—';
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(emp);
    return acc;
  }, {} as Record<string, Employee[]>);
}

function parseTimeToMinutes(timeStr?: string): number | null {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr.trim())) return null;
  const [h, m] = timeStr.trim().split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function computeShiftMetrics(params: {
  checkIn?: string;
  checkOut?: string;
  shiftStart?: string;
  shiftEnd?: string;
}): {
  lateMinutes: number;
  earlyLeaveMinutes: number;
  overtimeMinutes: number;
  workingHours: number;
} {
  const checkInMin = parseTimeToMinutes(params.checkIn);
  const checkOutMin = parseTimeToMinutes(params.checkOut);
  const shiftStartMin = parseTimeToMinutes(params.shiftStart || '09:00') ?? 540;
  const shiftEndMin = parseTimeToMinutes(params.shiftEnd || '17:00') ?? 1020;

  const lateMinutes = checkInMin !== null ? Math.max(0, checkInMin - shiftStartMin) : 0;
  const earlyLeaveMinutes = checkOutMin !== null ? Math.max(0, shiftEndMin - checkOutMin) : 0;
  const overtimeMinutes = checkOutMin !== null ? Math.max(0, checkOutMin - shiftEndMin) : 0;
  const workingHours =
    checkInMin !== null && checkOutMin !== null && checkOutMin > checkInMin
      ? Math.round(((checkOutMin - checkInMin) / 60) * 100) / 100
      : 0;

  return {
    lateMinutes,
    earlyLeaveMinutes,
    overtimeMinutes,
    workingHours
  };
}

export function summarizeEmployeeMonthAttendance(
  records: AttendanceRecord[],
  employeeId: string,
  monthKey: string
) {
  const empRecords = records.filter(
    r => r.employeeId === employeeId && r.date.startsWith(monthKey)
  );
  const presentDays = empRecords.filter(r => r.status === 'present').length;
  const remoteDays = empRecords.filter(r => r.status === 'remote').length;
  const halfDays = empRecords.filter(r => r.status === 'half_day').length;
  const leaveDays = empRecords.filter(r => r.status === 'leave').length;
  const absentDays = empRecords.filter(r => r.status === 'absent').length;
  const lateMinutes = empRecords.reduce((s, r) => s + (r.lateMinutes || 0), 0);
  const overtimeMinutes = empRecords.reduce((s, r) => s + (r.overtimeMinutes || 0), 0);
  const workingHours =
    Math.round(empRecords.reduce((s, r) => s + (r.workingHours || 0), 0) * 100) / 100;

  return {
    totalRecords: empRecords.length,
    presentDays,
    remoteDays,
    halfDays,
    leaveDays,
    absentDays,
    effectivePresentDays: presentDays + remoteDays + halfDays * 0.5,
    effectiveAbsentDays: absentDays + halfDays * 0.5,
    lateMinutes,
    overtimeMinutes,
    workingHours
  };
}

export function getEmployeeDailySalaryRate(emp?: Employee | null, daysInMonth = 30): number {
  if (!emp || daysInMonth <= 0) return 0;
  const monthly = (emp.basicSalary || 0) + (emp.housingAllowance || 0) + (emp.transportAllowance || 0);
  return Math.round((monthly / daysInMonth) * 100) / 100;
}

function mapRawPunchState(raw: unknown): BiometricPunchEvent['punchState'] {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === '0' || s === 'in' || s === 'checkin' || s === 'check_in' || s === 'i') return 'in';
  if (s === '1' || s === 'out' || s === 'checkout' || s === 'check_out' || s === 'o') return 'out';
  if (s === '2' || s === 'break_out' || s === 'breakout') return 'break_out';
  if (s === '3' || s === 'break_in' || s === 'breakin') return 'break_in';
  if (s === '4' || s === 'ot_in') return 'ot_in';
  if (s === '5' || s === 'ot_out') return 'ot_out';
  return 'unknown';
}

function normalizeDateTimeParts(rawTs: string): { date: string; time: string; iso: string } | null {
  const clean = rawTs.trim();
  // Matches YYYY-MM-DD HH:mm[:ss] or YYYY/MM/DDTHH:mm[:ss]
  const m = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return null;
  const year = m[1];
  const month = m[2].padStart(2, '0');
  const day = m[3].padStart(2, '0');
  const hour = m[4].padStart(2, '0');
  const minute = m[5].padStart(2, '0');
  const second = (m[6] || '00').padStart(2, '0');
  const date = `${year}-${month}-${day}`;
  const time = `${hour}:${minute}`;
  return { date, time, iso: `${date} ${time}:${second}` };
}

/**
 * Parses ZKTeco USB attlog.dat (tab-separated) or CSV / whitespace punch files
 */
export function parseBiometricAttlogText(
  rawText: string,
  meta?: { deviceId?: string; deviceName?: string; serialNumber?: string; branchId?: string }
): BiometricPunchEvent[] {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);

  const events: BiometricPunchEvent[] = [];
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    // Skip CSV header rows
    if (/^(pin|user_?id|emp|employee|code|id)\s*[,;\t]/i.test(line) && !/\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(line)) {
      continue;
    }

    // Try tab-separated or comma/semicolon-separated first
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

    // Timestamp might span two whitespace columns (date + time) or be a single column
    let tsParsed = normalizeDateTimeParts(parts[1] || '');
    let stateColIdx = 2;
    let verifyColIdx = 3;

    if (!tsParsed && parts.length >= 3 && /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(parts[1]) && /^\d{1,2}:\d{2}/.test(parts[2])) {
      tsParsed = normalizeDateTimeParts(`${parts[1]} ${parts[2]}`);
      stateColIdx = 3;
      verifyColIdx = 4;
    }
    // Support separate date column followed by time column anywhere in CSV (pin, name, date, time, state)
    if (!tsParsed) {
      for (let i = 1; i < parts.length; i++) {
        const direct = normalizeDateTimeParts(parts[i]);
        if (direct) {
          tsParsed = direct;
          stateColIdx = i + 1;
          verifyColIdx = i + 2;
          break;
        }
        if (i + 1 < parts.length && /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(parts[i]) && /^\d{1,2}:\d{2}/.test(parts[i + 1])) {
          tsParsed = normalizeDateTimeParts(`${parts[i]} ${parts[i + 1]}`);
          stateColIdx = i + 2;
          verifyColIdx = i + 3;
          break;
        }
      }
    }

    if (!tsParsed) continue;

    events.push({
      id: `p-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      pin,
      timestamp: tsParsed.iso,
      date: tsParsed.date,
      time: tsParsed.time,
      punchState: mapRawPunchState(parts[stateColIdx]),
      verifyMode: parts[verifyColIdx] || undefined,
      deviceId: meta?.deviceId,
      deviceName: meta?.deviceName,
      serialNumber: meta?.serialNumber,
      branchId: meta?.branchId
    });
  }
  return events;
}

export function matchEmployeeByBiometricPin(
  employees: Employee[],
  rawPin: string,
  preferredBranchId?: string
): Employee | undefined {
  const cleanPin = String(rawPin || '').trim();
  if (!cleanPin) return undefined;
  const lowerPin = cleanPin.toLowerCase();
  const strippedNumeric = /^\d+$/.test(cleanPin) ? String(Number(cleanPin)) : '';

  const candidates = employees.filter(emp => {
    const bioId = (emp.biometricUserId || '').trim();
    const empCode = (emp.employeeCode || '').trim();
    if (bioId && (bioId.toLowerCase() === lowerPin || (strippedNumeric && /^\d+$/.test(bioId) && String(Number(bioId)) === strippedNumeric))) {
      return true;
    }
    if (empCode && empCode.toLowerCase() === lowerPin) {
      return true;
    }
    if (strippedNumeric && empCode) {
      const codeDigitsMatch = empCode.match(/(\d+)$/);
      if (codeDigitsMatch && String(Number(codeDigitsMatch[1])) === strippedNumeric) {
        return true;
      }
    }
    return false;
  });

  if (candidates.length === 0) return undefined;
  if (preferredBranchId && preferredBranchId !== 'all') {
    const branchMatch = candidates.find(e => e.branchId === preferredBranchId);
    if (branchMatch) return branchMatch;
  }
  return candidates.find(e => e.isActive) || candidates[0];
}

export function aggregatePunchesToAttendance(params: {
  punches: BiometricPunchEvent[];
  employees: Employee[];
  hrDepartments: HrDepartment[];
  hrShifts?: WorkShift[];
  settings: BiometricSyncSettings;
  devices: BiometricDeviceConfig[];
  existingRecords?: AttendanceRecord[];
}): {
  records: Array<Omit<AttendanceRecord, 'id' | 'createdAt'>>;
  unmatchedPins: string[];
  matchedPunchesCount: number;
} {
  const { punches, employees, hrDepartments, hrShifts = [], settings, devices, existingRecords = [] } = params;
  const unmatchedSet = new Set<string>();
  const grouped = new Map<
    string,
    {
      employee: Employee;
      date: string;
      punches: BiometricPunchEvent[];
      device?: BiometricDeviceConfig;
    }
  >();

  let matchedPunchesCount = 0;

  for (const punch of punches) {
    const dev =
      devices.find(d => d.id === punch.deviceId) ||
      devices.find(d => punch.serialNumber && d.serialNumber && d.serialNumber.toLowerCase() === punch.serialNumber.toLowerCase());

    const preferredBranchId =
      settings.architectureMode === 'multi_branch' && dev?.branchId && dev.branchId !== 'all'
        ? dev.branchId
        : undefined;

    const emp = matchEmployeeByBiometricPin(employees, punch.pin, preferredBranchId);
    if (!emp) {
      unmatchedSet.add(punch.pin);
      continue;
    }

    matchedPunchesCount += 1;
    const key = `${emp.id}__${punch.date}`;
    if (!grouped.has(key)) {
      grouped.set(key, { employee: emp, date: punch.date, punches: [punch], device: dev });
    } else {
      const bucket = grouped.get(key)!;
      bucket.punches.push(punch);
      if (!bucket.device && dev) bucket.device = dev;
    }
  }

  const graceLate = Math.max(0, Number(settings.graceLateMinutes) || 0);
  const minGap = Math.max(0, Number(settings.minPunchGapMinutes) || 0);
  const records: Array<Omit<AttendanceRecord, 'id' | 'createdAt'>> = [];

  for (const bucket of grouped.values()) {
    const sorted = [...bucket.punches].sort((a, b) => a.time.localeCompare(b.time));
    // Deduplicate rapid accidental double-taps within minGap minutes
    const deduped: BiometricPunchEvent[] = [];
    for (const p of sorted) {
      const pMin = parseTimeToMinutes(p.time);
      const prev = deduped[deduped.length - 1];
      const prevMin = prev ? parseTimeToMinutes(prev.time) : null;
      if (minGap > 0 && pMin !== null && prevMin !== null && pMin - prevMin < minGap && p.punchState === prev.punchState) {
        continue;
      }
      deduped.push(p);
    }

    if (deduped.length === 0) continue;

    let checkIn: string | undefined;
    let checkOut: string | undefined;

    if (settings.punchMode === 'check_in_out_code') {
      const inPunches = deduped.filter(p => p.punchState === 'in' || p.punchState === 'ot_in');
      const outPunches = deduped.filter(p => p.punchState === 'out' || p.punchState === 'ot_out');
      checkIn = inPunches[0]?.time || deduped[0].time;
      checkOut =
        outPunches.length > 0
          ? outPunches[outPunches.length - 1].time
          : deduped.length > 1
          ? deduped[deduped.length - 1].time
          : undefined;
    } else {
      // first_in_last_out / nearest_shift
      checkIn = deduped[0].time;
      checkOut = deduped.length > 1 ? deduped[deduped.length - 1].time : undefined;
    }

    // Preserve earliest/latest if merging with existing same-day biometric punches
    const existing = existingRecords.find(
      r => r.employeeId === bucket.employee.id && r.date === bucket.date
    );
    if (existing?.source === 'biometric') {
      if (existing.checkIn && (!checkIn || existing.checkIn < checkIn)) {
        checkIn = existing.checkIn;
      }
      if (existing.checkOut && (!checkOut || existing.checkOut > checkOut)) {
        checkOut = existing.checkOut;
      }
    }

    if (checkIn && checkOut && checkOut === checkIn) {
      checkOut = undefined;
    }

    const emp = bucket.employee;
    const resolvedShift = resolveEmployeeShiftTimes(emp, hrDepartments, hrShifts);

    const rawMetrics = computeShiftMetrics({
      checkIn,
      checkOut,
      shiftStart: resolvedShift.shiftStart,
      shiftEnd: resolvedShift.shiftEnd
    });

    const effectiveShiftGrace =
      typeof resolvedShift.graceMinutes === 'number' ? Math.max(0, resolvedShift.graceMinutes) : graceLate;
    const effectiveLate =
      rawMetrics.lateMinutes <= effectiveShiftGrace ? 0 : rawMetrics.lateMinutes - effectiveShiftGrace;

    const devName =
      bucket.device?.name || deduped[0].deviceName || 'Biometric Device';
    const resolvedBranchId =
      bucket.device?.branchId && bucket.device.branchId !== 'all'
        ? bucket.device.branchId
        : emp.branchId;

    records.push({
      date: bucket.date,
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      branchId: resolvedBranchId,
      status: 'present',
      checkIn,
      checkOut,
      lateMinutes: effectiveLate,
      earlyLeaveMinutes: rawMetrics.earlyLeaveMinutes,
      overtimeMinutes: rawMetrics.overtimeMinutes,
      workingHours: rawMetrics.workingHours,
      source: 'biometric',
      biometricDeviceId: bucket.device?.id || deduped[0].deviceId,
      biometricDeviceName: devName,
      rawPunchesCount: deduped.length,
      notes: existing?.notes || `بصمة آلية · ${devName} (${deduped.length})`
    });
  }

  return {
    records,
    unmatchedPins: Array.from(unmatchedSet),
    matchedPunchesCount
  };
}
