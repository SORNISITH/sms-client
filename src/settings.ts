import { z } from 'zod';

export const settingsSchema = z.object({
  defaultCountry: z
    .string()
    .min(2)
    .max(4)
    .default('us')
    .describe('Country code preselected when requesting a new temporary number.'),
  defaultService: z
    .string()
    .min(1)
    .max(20)
    .default('tg')
    .describe('Social platform service code preselected in the request bar.'),
  ttlMinutes: z
    .number()
    .int()
    .min(5)
    .max(60)
    .default(20)
    .describe('Minutes before an unused number expires and is refunded.'),
  maxActiveNumbers: z
    .number()
    .int()
    .min(1)
    .max(50)
    .default(10)
    .describe('Maximum number of temporary numbers allowed open at the same time.'),
  mockSmsDelaySec: z
    .number()
    .int()
    .min(2)
    .max(120)
    .default(8)
    .describe('Seconds to wait before the built-in sandbox delivers a test SMS.'),
  autoCopyHint: z
    .boolean()
    .default(true)
    .describe('Highlight the newest OTP code row in the inbox when an SMS arrives.'),
  retainHistoryDays: z
    .number()
    .int()
    .min(1)
    .max(365)
    .default(30)
    .describe('Number of days to keep completed, cancelled, and expired records.'),
});

export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: Settings = settingsSchema.parse({});

export interface SettingMeta {
  key: keyof Settings;
  type: 'string' | 'number' | 'boolean';
  defaultValue: string | number | boolean;
  description: string;
  min?: number;
  max?: number;
}

export function getSettingsMeta(): SettingMeta[] {
  const shape = settingsSchema.shape;
  return (Object.keys(shape) as Array<keyof Settings>).map((key) => {
    const field = shape[key];
    const description = field.description ?? '';
    const inner = field instanceof z.ZodDefault ? field._def.innerType : field;

    if (inner instanceof z.ZodBoolean) {
      return {
        key,
        type: 'boolean',
        defaultValue: DEFAULT_SETTINGS[key],
        description,
      };
    }

    if (inner instanceof z.ZodNumber) {
      const checks = inner._def.checks;
      const min = checks.find((c) => c.kind === 'min')?.value;
      const max = checks.find((c) => c.kind === 'max')?.value;
      return {
        key,
        type: 'number',
        defaultValue: DEFAULT_SETTINGS[key],
        description,
        min,
        max,
      };
    }

    return {
      key,
      type: 'string',
      defaultValue: DEFAULT_SETTINGS[key],
      description,
    };
  });
}
