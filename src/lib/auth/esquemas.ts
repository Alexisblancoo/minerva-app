import { z } from "zod";

export const credencialesSchema: z.ZodType<{ email: string; password: string }> = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(72),
});
