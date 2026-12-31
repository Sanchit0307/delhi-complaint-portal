import { z } from 'zod';
import { DEPARTMENTS } from '@/lib/constants';

export const DEPARTMENT_SHORT_NAMES = DEPARTMENTS.map((dept) => dept.shortName) as [
  string,
  ...string[],
];
export const URGENCY_LEVELS = ['Normal', 'Urgent', 'Emergency'] as const;
export const SUPPORTED_LANGUAGES = ['en', 'hi'] as const;

export const PHONE_PATTERN = /^\+?[\d\s\-()]{7,20}$/;

export const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined))
  .refine(
    (val) => {
      if (val === undefined) return true;
      const digits = val.replace(/\D/g, '');
      return PHONE_PATTERN.test(val) && digits.length >= 7 && digits.length <= 15;
    },
    { message: 'Please provide a valid phone number (7 to 15 digits).' }
  );

export const generateLetterSchema = z.object({
  department: z.enum(DEPARTMENT_SHORT_NAMES, {
    message: `Department must be one of: ${DEPARTMENT_SHORT_NAMES.join(', ')}.`,
  }),
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(120, 'Name must be 120 characters or fewer.'),
  phone: optionalPhoneSchema,
  address: z
    .string()
    .trim()
    .min(1, 'Address is required.')
    .max(300, 'Address must be 300 characters or fewer.'),
  problem: z
    .string()
    .trim()
    .min(1, 'Problem description is required.')
    .max(3000, 'Problem description must be 3000 characters or fewer.'),
  urgency: z.enum(URGENCY_LEVELS).default('Normal'),
  lang: z.enum(SUPPORTED_LANGUAGES).default('en'),
});

export type ComplaintInput = z.infer<typeof generateLetterSchema>;
