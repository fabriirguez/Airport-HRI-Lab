// CSV export of a session (block 6, R5): three flat tables — events, poses and a summary per attempt — with the session
// identifiers in every row, units in the column names and the ORIGIN of each datum (participant / robot / moderator /
// system for events, sim for poses, derived for the summary), so simulation metrics and participant data never mix
// without a source column. Works on session@0.3 and on older session@0.1/0.2 files: fields an old file does not carry are
// written as `unknown` (never guessed). Column meanings: docs/DATA_DICTIONARY.md.
import type { ExportedSession, Pose, AttemptState } from '../mission/mission.ts';
import type { SimEvent } from '../events/eventLog.ts';
import { summarize } from '../mission/summary.ts';

export const UNKNOWN = 'unknown';
type Cell = string | number | boolean | null | undefined;

/** Session-level identifiers repeated in every row of every table (joinable across tables and files). */
export const ID_COLUMNS = ['schema', 'session_id', 'participant_code', 'session_type', 'automated_test', 'condition', 'control', 'channel', 'wizard_script_id', 'wizard_script_hash', 'following', 'collisions', 'graphics_profile', 'graphics_effective', 'graphics_profile_version', 'graphics_manifest_sha256', 'single_key_shortcuts', 'exported_at_t_elapsed_ms', 'app_version', 'build_commit', 'build_built_at_utc', 'build_tree_clean', 'config_effective_hash', 'scenario_id', 'scenario_hash', 'floorplan_hash', 'checkin_id', 'checkin_hash', 'params_hash'] as const;
export const EVENT_COLUMNS = [...ID_COLUMNS, 'attempt', 'seq', 't_elapsed_ms', 't_real_ms', 't_wall_iso', 'origin', 'type', 'destination_id', 'data_json'] as const;
export const POSE_COLUMNS = [...ID_COLUMNS, 'attempt', 'attempt_basis', 't_elapsed_ms', 'origin', 'robot_x_m', 'robot_y_m', 'robot_heading_rad', 'passenger_x_m', 'passenger_y_m', 'passenger_heading_rad'] as const;
export const ATTEMPT_COLUMNS = [...ID_COLUMNS, 'attempt', 'origin', 'task_id', 'target_id', 'status', 'outcome', 'time_on_task_ms', 'time_on_task_real_ms', 'errors', 'helps', 'last_guide_requested_for', 'robot_arrived_before_close', 'reached_target_unguided', 'follow_waits', 'follow_wait_ms', 'blocks', 'blocked_ms', 'wizard_turns', 'wizard_clarifications', 'wizard_screen_choice_offers', 'wizard_out_of_catalogue_infos', 'wizard_off_task_redirects', 'turns_after_clarification', 'operator_errors', 'request_discrepancies', 'errors_after_operator_deviation', 'responses_applied', 'responses_presented', 'decision_latency_median_real_ms', 'presentation_latency_median_real_ms'] as const;
/** block 9: one row per C09 turn (operator record). Boundaries are MARKED BY HAND by the operator, not detected speech times. */
export const TURN_COLUMNS = [...ID_COLUMNS, 'attempt', 'turn', 'origin', 'boundary', 'turn_started_t_elapsed_ms', 'turn_ended_t_elapsed_ms', 'turn_duration_real_ms', 'transcript', 'transcript_revisions', 'category', 'classification_revisions', 'expected_response_id', 'chosen_response_id', 'follows_script', 'applied_kind', 'applied_text', 'applied_destination', 'decided_t_elapsed_ms', 'decision_latency_from_turn_end_real_ms', 'presented_confirmed', 'presented_confirmed_by', 'presented_t_elapsed_ms', 'presentation_latency_from_turn_end_real_ms', 'operator_errors'] as const;
/** value of the C09 columns in sessions without the «Mago de Oz» mode */
export const NOT_APPLICABLE = 'na';

/** RFC 4180 cell: quoted when it contains a comma, quote or line break; null/undefined → empty. */
export function csvCell(v: Cell): string {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '') : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function toCsv(columns: readonly string[], rows: Array<Record<string, Cell>>): string {
  return [columns.join(','), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(','))].join('\r\n') + '\r\n';
}

/** Any session file (0.1, 0.2 or 0.3) → the identifiers of ID_COLUMNS, `unknown` where the file has no such field. */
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
    // block 9: files before it do not record the control mode or the channel: unknown (they were scripted, screen only)
    automated_test: or(m['automatedTest']), control: or((m['conditions'] as Record<string, unknown> | undefined)?.['control']), channel: or((m['conditions'] as Record<string, unknown> | undefined)?.['channel']),
    wizard_script_id: cfg['wizardScriptId'] === undefined ? UNKNOWN : (cfg['wizardScriptId'] as Cell) ?? '', wizard_script_hash: cfg['wizardScriptHash'] === undefined ? UNKNOWN : (cfg['wizardScriptHash'] as Cell) ?? '',
    following: or((m['conditions'] as Record<string, unknown> | undefined)?.['following']), collisions: or((m['conditions'] as Record<string, unknown> | undefined)?.['collisions']),
    app_version: or(m['appVersion']), build_commit: or(build['commit']), build_built_at_utc: or(build['builtAtUtc']),
    build_tree_clean: build['treeClean'] === undefined || build['treeClean'] === null ? UNKNOWN : (build['treeClean'] as boolean),
    config_effective_hash: or(cfg['effectiveHash']), scenario_id: or(m['scenarioId']), scenario_hash: or(cfg['scenarioHash']),
    floorplan_hash: or(cfg['floorplanHash'] ?? m['floorplanHash']),
    // a 0.1 file does not say whether a check-in configuration was used: unknown, not «none»
    checkin_id: cfg['checkinId'] === undefined ? UNKNOWN : (cfg['checkinId'] as Cell) ?? '', checkin_hash: cfg['checkinHash'] === undefined ? UNKNOWN : (cfg['checkinHash'] as Cell) ?? '',
    params_hash: or(cfg['paramsHash']),
    // Enhanced P-4 (session@0.3): graphics profile selected, effective at export (after any fallback), its version and the
    // SHA-256 of the resource manifest (empty for legacy: no Enhanced resources); files before 0.3: unknown (Academic Edition)
    ...graphicsIds(m['graphics'] as Record<string, unknown> | undefined),
  };
}
function graphicsIds(g: Record<string, unknown> | undefined): Record<'graphics_profile' | 'graphics_effective' | 'graphics_profile_version' | 'graphics_manifest_sha256', Cell> {
  if (!g) return { graphics_profile: UNKNOWN, graphics_effective: UNKNOWN, graphics_profile_version: UNKNOWN, graphics_manifest_sha256: UNKNOWN };
  const assets = g['assets'] as Record<string, unknown> | null | undefined;
  return { graphics_profile: g['selected'] as Cell, graphics_effective: g['effective'] as Cell, graphics_profile_version: g['profileVersion'] as Cell, graphics_manifest_sha256: (assets?.['manifestSha256'] as Cell) ?? '' };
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
      ...wizardCells(ids.control, sum?.wizard ?? null),
    };
  }));
}

/** C09 columns of the attempt table: values in «Mago de Oz» sessions, `na` in scripted ones, `unknown` before block 9. */
function wizardCells(control: Cell, w: import('../mission/summary.ts').WizardSummary | null): Record<string, Cell> {
  const fill = (v: Cell) => ({ wizard_turns: v, wizard_clarifications: v, wizard_screen_choice_offers: v, wizard_out_of_catalogue_infos: v, wizard_off_task_redirects: v, turns_after_clarification: v, operator_errors: v, request_discrepancies: v, errors_after_operator_deviation: v, responses_applied: v, responses_presented: v, decision_latency_median_real_ms: v, presentation_latency_median_real_ms: v });
  if (control === UNKNOWN) return fill(UNKNOWN);
  if (control !== 'wizard' || !w) return fill(NOT_APPLICABLE);
  return { wizard_turns: w.turns, wizard_clarifications: w.clarifications, wizard_screen_choice_offers: w.screenChoiceOffers, wizard_out_of_catalogue_infos: w.outOfCatalogueInfos, wizard_off_task_redirects: w.offTaskRedirects, turns_after_clarification: w.turnsAfterClarification, operator_errors: w.operatorErrors, request_discrepancies: w.requestDiscrepancies, errors_after_operator_deviation: w.errorsAfterOperatorDeviation, responses_applied: w.responsesApplied, responses_presented: w.responsesPresented, decision_latency_median_real_ms: w.decisionLatencyMedianRealMs ?? '', presentation_latency_median_real_ms: w.presentationLatencyMedianRealMs ?? '' };
}
/** block 9: the C09 turns of a session, rebuilt from the operator and robot events (empty table in scripted sessions). */
export function turnsCsv(s: ExportedSession): string {
  const ids = sessionIds(s);
  type Row = Record<string, Cell>;
  const rows = new Map<string, Row>();
  const row = (attempt: number, turn: number): Row => { const k = `${attempt}/${turn}`; if (!rows.has(k)) rows.set(k, { ...ids, attempt, turn, origin: 'operator', boundary: 'manual', transcript_revisions: 0, classification_revisions: 0, operator_errors: 0, presented_confirmed: false }); return rows.get(k)!; };
  for (const e of s.events) {
    const turn = e.data['turn']; if (typeof turn !== 'number' || turn < 1) continue;
    const r = () => row(e.attempt, turn);
    if (e.type === 'operator.turn_started') r()['turn_started_t_elapsed_ms'] = e.t_elapsed;
    if (e.type === 'operator.turn_ended') { r()['turn_ended_t_elapsed_ms'] = e.t_elapsed; r()['turn_duration_real_ms'] = e.data['durationRealMs'] as number; }
    if (e.type === 'operator.request_transcribed') { r()['transcript'] = e.data['text'] as string; r()['transcript_revisions'] = (r()['transcript_revisions'] as number) + 1; }
    // the category is the FINAL classification of the turn (every revision stays in the events)
    if (e.type === 'operator.request_classified') { r()['category'] = e.data['category'] as string; r()['expected_response_id'] = e.data['expectedResponseId'] as string; r()['classification_revisions'] = (r()['classification_revisions'] as number) + 1; }
    if (e.type === 'operator.response_selected') { r()['chosen_response_id'] = e.data['responseId'] as string; r()['expected_response_id'] = e.data['expectedResponseId'] as string; r()['follows_script'] = e.data['followsScript'] as boolean; r()['applied_kind'] = e.data['kind'] as string; r()['applied_text'] = (e.data['text'] as string | null) ?? ''; r()['applied_destination'] = (e.data['destination'] as string | null) ?? ''; r()['decided_t_elapsed_ms'] = e.t_elapsed; r()['decision_latency_from_turn_end_real_ms'] = e.data['decisionLatencyFromTurnEndRealMs'] as number; }
    if (e.type === 'robot.response_presented') { r()['presented_confirmed'] = true; r()['presented_confirmed_by'] = e.data['confirmedBy'] as string; r()['presented_t_elapsed_ms'] = e.t_elapsed; r()['presentation_latency_from_turn_end_real_ms'] = e.data['presentationLatencyFromTurnEndRealMs'] as number; }
    if (e.type === 'operator.error') r()['operator_errors'] = (r()['operator_errors'] as number) + 1;
  }
  return toCsv(TURN_COLUMNS, [...rows.values()]);
}

/** The CSV files of a session, with their file names (the turns table only in C09 sessions). */
export function sessionCsvFiles(s: ExportedSession): Array<{ name: string; csv: string }> {
  const base = `airport-hri-lab_${s.meta?.participantCode ?? UNKNOWN}_${s.meta?.sessionId ?? UNKNOWN}`;
  const files = [{ name: `${base}_eventos.csv`, csv: eventsCsv(s) }, { name: `${base}_poses.csv`, csv: posesCsv(s) }, { name: `${base}_intentos.csv`, csv: attemptsCsv(s) }];
  if (s.meta?.conditions?.control === 'wizard') files.push({ name: `${base}_turnos.csv`, csv: turnsCsv(s) });
  return files;
}
