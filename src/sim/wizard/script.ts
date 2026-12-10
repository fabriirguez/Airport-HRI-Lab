// C09 «Mago de Oz» script (block 9): closed set of request categories and robot responses, and the branch of the script
// for each category. Pure; validated with zod. The operator can only present responses of this script (R6); free text is
// for transcriptions and notes, never shown to the participant.
import { z } from 'zod';

const text = z.record(z.string(), z.string());
export const WIZARD_CHANNEL = 'oral_request_written_response' as const;
export const wizardScriptSchema = z.object({
  id: z.string(),
  version: z.number().int(),
  channel: z.literal(WIZARD_CHANNEL),
  scenarioId: z.string(),
  taskId: z.string(),
  instruction: text,
  card: text,
  categories: z.array(z.object({ id: z.enum(['clear_A', 'clear_B', 'ambiguous', 'out_of_catalogue', 'off_task']), label: text, destination: z.string().optional() })),
  responses: z.array(z.object({
    id: z.string(),
    /** route = destination routed (confirmation on screen); clarification = asks again; screen_choice = offers the list on
     *  screen (NOT counted as a clarification, review of PR #19); information = out-of-catalogue; redirect = off-task request */
    kind: z.enum(['route', 'clarification', 'screen_choice', 'information', 'redirect']),
    destination: z.string().optional(),
    /** 'choose' = the robot screen also shows the destination list (the participant can choose by touch) */
    screen: z.enum(['choose']).optional(),
    text: text.optional(),
    label: text.optional(),
  })),
  branches: z.object({ clear_A: z.array(z.string()), clear_B: z.array(z.string()), ambiguous: z.array(z.string()), out_of_catalogue: z.array(z.string()), off_task: z.array(z.string()) }),
  debrief: z.object({ status: z.string(), title: text, text: text }),
}).superRefine((s, ctx) => {
  const ids = new Set(s.responses.map((r) => r.id));
  for (const [cat, list] of Object.entries(s.branches)) for (const r of list) if (!ids.has(r)) ctx.addIssue({ code: 'custom', message: `branch ${cat} names unknown response ${r}` });
  for (const r of s.responses) {
    if (r.kind === 'route' && !r.destination) ctx.addIssue({ code: 'custom', message: `route response ${r.id} has no destination` });
    if (r.kind !== 'route' && !r.text) ctx.addIssue({ code: 'custom', message: `response ${r.id} has no text` });
  }
});
export type WizardScript = z.infer<typeof wizardScriptSchema>;
export type RequestCategory = WizardScript['categories'][number]['id'];
export type WizardResponse = WizardScript['responses'][number];

/**
 * Response the script prescribes for a classified request. Clarification cycle (Work, review of PR #19): the n-th
 * ambiguous request of the CURRENT CYCLE gets the n-th rung of the ambiguous branch (two clarifications, then the
 * screen-choice offer, which stays from then on). The cycle keeps its count while out-of-catalogue or off-task requests
 * are interleaved, and ends — the count goes back to 0 — when a destination is routed. Documented in D-033.
 */
export function expectedResponse(script: WizardScript, category: RequestCategory, ambiguousSoFar: number): string {
  const list = script.branches[category];
  if (category === 'ambiguous') return list[Math.min(ambiguousSoFar, list.length - 1)]!;
  return list[0]!;
}
export const responseById = (script: WizardScript, id: string): WizardResponse | undefined => script.responses.find((r) => r.id === id);
