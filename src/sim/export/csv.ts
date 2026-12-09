// CSV export of a session (block 6, R5): three flat tables — events, poses and a summary per attempt — with the session
// identifiers in every row, units in the column names and the ORIGIN of each datum (participant / robot / moderator /
// system for events, sim for poses, derived for the summary), so simulation metrics and participant data never mix
// without a source column. Works on session@0.2 and on older session@0.1 files: fields an old file does not carry are
// written as `unknown` (never guessed). Column meanings: docs/DATA_DICTIONARY.md.
import type { ExportedSession, Pose, AttemptState } from '../mission/mission.ts';
import type { SimEvent } from '../events/eventLog.ts';
import { summarize } from '../mission/summary.ts';

export const UNKNOWN = 'unknown';
type Cell = string | number | boolean | null | undefined;

/** Session-level identifiers repeated in every row of every table (joinable across tables and files). */
export const ID_COLUMNS = ['schema', 'session_id', 'participant_code', 'session_type', 'condition', 'following', 'collisions', 'single_key_shortcuts', 'exported_at_t_elapsed_ms', 'app_version', 'build_commit', 'build_built_at_utc', 'build_tree_clean', 'config_effective_hash', 'scenario_id', 'scenario_hash', 'floorplan_hash', 'checkin_id', 'checkin_hash', 'params_hash'] as const;
export const EVENT_COLUMNS = [...ID_COLUMNS, 'attempt', 'seq', 't_elapsed_ms', 't_real_ms', 't_wall_iso', 'origin', 'type', 'destination_id', 'data_json'] as const;
export const POSE_COLUMNS = [...ID_COLUMNS, 'attempt', 'attempt_basis', 't_elapsed_ms', 'origin', 'robot_x_m', 'robot_y_m', 'robot_heading_rad', 'passenger_x_m', 'passenger_y_m', 'passenger_heading_rad'] as const;
export const ATTEMPT_COLUMNS = [...ID_COLUMNS, 'attempt', 'origin', 'task_id', 'target_id', 'status', 'outcome', 'time_on_task_ms', 'time_on_task_real_ms', 'errors', 'helps', 'last_guide_requested_for', 'robot_arrived_before_close', 'reached_target_unguided', 'follow_waits', 'follow_wait_ms', 'blocks', 'blocked_ms'] as const;

/** RFC 4180 cell: quoted when it contains a comma, quote or line break; null/undefined → empty. */
export function csvCell(v: Cell): string {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '') : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function toCsv(columns: readonly string[], rows: Array<Record<string, Cell>>): string {
  return [columns.join(','), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(','))].join('\r\n') + '\r\n';
}

/** Any session file (0.1 or 0.2) → the identifiers of ID_COLUMNS, `unknown` where the file has no such field. */
export function sessionIds(s: ExportedSession | Record<string, unknown>): Record<(typeof ID_COLUMNS)[number], Cell> {
  const x = s as { schema?: string; meta?: Record<string, unknown> };
  const m = (x.meta ?? {}) as Record<string, unknown>;
  const build = (m['build'] ?? {}) as Record<string, unknown>, cfg = (m['config'] ?? {}) as Record<string, unknown>;
  const or = (v: unknown): Cell => (v === undefined ? UNKNOWN : (v as Cell));
  return {
    schema: or(x.schema), session_id: or(m['sessionId']), participant_code: or(m['participantCode']), session_type: or(m['sessionType']), condition: or(m['condition']),
    // block 7: sessions before it ran with fixed guiding and no collisions, but the file does not record it: unknown
    exported_at_t_elapsed_ms: or((x as { exportedAt?: { t_elapsed?: number } }).exportedAt?.t_elapsed),
    // block 8: shortcut setting at the start of the session (changes are events); files before block 8: unknown
    single_key_shortcuts: or((m['input'] as Record<string, unknown> | undefined)?.['singleKeyShortcuts']),
    following: or((m['conditions'] as Record<string, unknown> | undefined)?.['following']), collisions: or((m['conditions'] as Record<string, unknown> | undefined)?.['collisions']),
    app_version: or(m['appVersion']), build_commit: or(build['commit']), build_built_at_utc: or(build['builtAtUtc']),
    build_tree_clean: build['treeClean'] === undefined || build['treeClean'] === null ? UNKNOWN : (build['treeClean'] as boolean),
    config_effective_hash: or(cfg['effectiveHash']), scenario_id: or(m['scenarioId']), scenario_hash: or(cfg['scenarioHash']),
    floorplan_hash: or(cfg['floorplanHash'] ?? m['floorplanHash']),
    // a 0.1 file does not say whether a check-in configuration was used: unknown, not «none»
    checkin_id: cfg['checkinId'] === undefined ? UNKNOWN : (cfg['checkinId'] as Cell) ?? '', checkin_hash: cfg['checkinHash'] === undefined ? UNKNOWN : (cfg['checkinHash'] as Cell) ?? '',
    params_hash: or(cfg['paramsHash']),
  };
}

export function eventsCsv(s: ExportedSession): string {
  const ids = sessionIds(s);
  return toCsv(EVENT_COLUMNS, s.events.map((e: SimEvent) => ({
    ...ids, attempt: e.attempt, seq: e.seq, t_elapsed_ms: e.t_elapsed, t_real_ms: e.t_real, t_wall_iso: e.t_wall, origin: e.actor, type: e.type,
    destination_id: typeof e.data['counterId'] === 'string' ? (e.data['counterId'] as string) : '', data_json: JSON.stringify(e.data),
  })));
}

/**
 * Attempt of each pose. session@0.2 records it when the pose is captured: it is used as is. For older files (0.1) it is
 * reconstructed from the moderator resets, the only events that change the attempt: a pose stamped strictly before the
 * first reset belongs to the initial attempt, strictly between two reset instants to the attempt opened by the earlier
 * one. A pose stamped at the SAME instant as a reset (or several) cannot be placed before or after it from the file: unknown.
 */
export function reconstructPoseAttempts(s: ExportedSession): Array<number | typeof UNKNOWN> {
  const resets = s.events.filter((e) => e.type === 'moderator.attempt_reset').map((e) => ({ t: e.t_elapsed, attempt: Number(e.data['attempt']) }));
  const initial = s.events.find((e) => e.type === 'system.session_created')?.attempt ?? 1;
  return s.poses.map((p) => {
    const recorded = (p as Partial<Pose>).attempt;
    if (typeof recorded === 'number') return recorded;
    if (resets.some((r) => r.t === p.t)) return UNKNOWN;
    const last = [...resets].reverse().find((r) => r.t < p.t);
    return last ? last.attempt : initial;
  });
}
export function posesCsv(s: ExportedSession): string {
  const ids = sessionIds(s), attempts = reconstructPoseAttempts(s);
  return toCsv(POSE_COLUMNS, s.poses.map((p: Pose, i) => ({
    ...ids, attempt: attempts[i], attempt_basis: typeof (p as Partial<Pose>).attempt === 'number' ? 'recorded' : attempts[i] === UNKNOWN ? 'unknown' : 'reconstructed',
    t_elapsed_ms: p.t, origin: 'sim',
    robot_x_m: p.robot.x, robot_y_m: p.robot.y, robot_heading_rad: p.robot.h, passenger_x_m: p.passenger.x, passenger_y_m: p.passenger.y, passenger_heading_rad: p.passenger.h,
  })));
}

export function attemptsCsv(s: ExportedSession): string {
  const ids = sessionIds(s), sums = summarize(s);
  const states = new Map(s.attempts.map((a: AttemptState) => [a.attempt, a]));
  const attempts = [...new Set([...sums.map((x) => x.attempt), ...s.attempts.filter((a) => a.status !== 'not_started').map((a) => a.attempt)])].sort((a, b) => a - b);
  return toCsv(ATTEMPT_COLUMNS, attempts.map((n) => {
    const sum = sums.find((x) => x.attempt === n), st = states.get(n);
    return {
      ...ids, attempt: n, origin: 'derived', task_id: sum?.taskId ?? st?.taskId ?? '', target_id: st?.targetCounterId ?? '', status: st?.status ?? (sum?.outcome === 'open' ? 'open' : 'closed'),
      outcome: sum?.outcome ?? 'open', time_on_task_ms: sum?.timeOnTaskMs ?? '', time_on_task_real_ms: sum?.timeOnTaskRealMs ?? '',
      errors: sum?.errors ?? st?.errors ?? 0, helps: sum?.helps ?? st?.helps ?? 0, last_guide_requested_for: sum?.lastGuideRequestedFor ?? st?.guideRequestedFor ?? '',
      robot_arrived_before_close: sum?.robotArrivedBeforeClose ?? false, reached_target_unguided: sum?.reachedTargetUnguided ?? 0,
      follow_waits: sum?.followWaits ?? 0, follow_wait_ms: sum ? (sum.followWaitMs === null ? UNKNOWN : sum.followWaitMs) : 0,
      blocks: sum?.blocks ?? 0, blocked_ms: sum ? (sum.blockedMs === null ? UNKNOWN : sum.blockedMs) : 0,
    };
  }));
}

/** The three CSV files of a session, with their file names. */
export function sessionCsvFiles(s: ExportedSession): Array<{ name: string; csv: string }> {
  const base = `airport-hri-lab_${s.meta?.participantCode ?? UNKNOWN}_${s.meta?.sessionId ?? UNKNOWN}`;
  return [{ name: `${base}_eventos.csv`, csv: eventsCsv(s) }, { name: `${base}_poses.csv`, csv: posesCsv(s) }, { name: `${base}_intentos.csv`, csv: attemptsCsv(s) }];
}
