import { z } from 'astro/zod';
import { plain } from './text';

export const line = z.string().trim().min(1);
/** Text the page shows exactly as written. Messages say the marks in words, because Astro prints ** as bold. */
export const plainLine = line.refine((text) => !/\*\*|\{value\}/.test(text), 'cannot use bold marks (two asterisks) or {value}, because only the prompt can have bold text and the value');

const control = z
  .strictObject({
    label: plainLine,
    min: z.number(),
    max: z.number(),
    step: z.number().positive(),
    default: z.number(),
    unit: z.enum(['ms', 's', 'px', '%', 'dB', 'meters', '°', 'none']), // none is a plain count
  })
  .superRefine((c, ctx) => {
    const onStep = (n: number) => Math.abs((n - c.min) / c.step - Math.round((n - c.min) / c.step)) < 1e-6;
    if (c.min >= c.max) ctx.addIssue({ code: 'custom', path: ['max'], message: 'must be greater than min' });
    if (c.default < c.min || c.default > c.max) ctx.addIssue({ code: 'custom', path: ['default'], message: 'must be between min and max' });
    if (!onStep(c.default) || !onStep(c.max)) ctx.addIssue({ code: 'custom', path: ['step'], message: 'default and max must be reachable from min in whole steps' });
  });

export const termSchema = z
  .strictObject({
    name: plainLine,
    kind: z.enum(['noun', 'verb', 'adjective']),
    aliases: z.array(plainLine).default([]),
    definition: plainLine,
    says: z.array(plainLine).min(2).max(5),
    search: z.array(plainLine).default([]),
    prompt: line,
    control: control.optional(),
    demo: line.optional(),
    code: z.strictObject({ without: line, with: line }).optional(), // code can use ** and {value} for real
    adjust: z.array(plainLine).min(1).max(2).optional(),
    watch: z.array(z.strictObject({ title: plainLine, text: plainLine })).min(1),
    origin: plainLine.optional(),
    related: z.array(z.strictObject({ name: plainLine, text: plainLine.optional() })).default([]), // text is for a name without a page
    sources: z.array(z.url({ protocol: /^https$/, error: 'must be a link that starts with https://' })).default([]),
  })
  .superRefine((t, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
    const hasValue = t.prompt.includes('{value}');
    if (hasValue && !t.control) issue(['prompt'], 'uses {value}, so the file needs a control');
    if (t.control && !hasValue) issue(['prompt'], 'must contain {value}, because the file has a control');
    if (t.control && !t.demo) issue(['control'], 'needs a demo to change');
    if (t.demo && t.code) issue(['code'], 'cannot be used together with demo');
    if ((t.prompt.match(/\*\*/g)?.length ?? 0) % 2) issue(['prompt'], 'has bold marks (two asterisks) that are never closed');
    const names = [t.name, ...t.aliases].map(plain).filter(Boolean);
    t.says.forEach((say, i) => {
      const used = names.find((n) => ` ${plain(say)}`.includes(` ${n}`));
      if (used) issue(['says', i], `contains "${used}", the word the reader does not know yet`);
    });
  });

export const topicSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: plainLine,
  line: plainLine,
  drawing: z.string().regex(/^[a-z0-9-]+\.svg$/),
  first: z.array(plainLine).min(1),
  sections: z.array(z.strictObject({ name: plainLine, terms: z.array(plainLine).min(1) })).min(1),
  order: z.number(),
});

export type TermData = z.infer<typeof termSchema>;
export type TopicData = z.infer<typeof topicSchema>;
export type Control = NonNullable<TermData['control']>;
