import { z } from "zod";

export const InputRowSchema = z.object({
  companyName: z.string().min(1),
  companyDomain: z.string().optional(),
  buyerRoles: z.array(z.string().min(1)).min(1),
});
export type InputRow = z.infer<typeof InputRowSchema>;

export const EnrichedContactSchema = z.object({
  apolloId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  title: z.string(),
  email: z.string().nullable(),
  emailStatus: z.string().nullable(),
  linkedinUrl: z.string().nullable(),
  companyName: z.string(),
  companyWebsite: z.string().nullable(),
});
export type EnrichedContact = z.infer<typeof EnrichedContactSchema>;

export const WebhookPayloadSchema = z.object({
  companies: z.array(InputRowSchema).min(1).max(100),
  maxCompanies: z.number().optional(),
});
export type WebhookPayload = z.infer<typeof WebhookPayloadSchema>;

export const WebhookResultSchema = z.object({
  companiesProcessed: z.number(),
  contactsFound: z.number(),
  contactsEnriched: z.number(),
  contacts: z.array(EnrichedContactSchema),
});
export type WebhookResult = z.infer<typeof WebhookResultSchema>;
