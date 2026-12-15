import { z } from "zod";
import { dbQuery } from "@/lib/db";
import { FEEDBACK_TYPES } from "@/lib/feedback-types";

export const feedbackSchema = z.object({
  type: z.enum(FEEDBACK_TYPES),
  message: z.string().trim().min(3).max(2000),
  name: z.string().trim().max(200).optional().default(""),
  email: z.union([z.literal(""), z.string().trim().email().max(200)]).optional().default(""),
  pageUrl: z.string().trim().max(500).optional().default(""),
  locale: z.enum(["de", "en"]).optional().default("de"),
  website: z.string().optional().default(""),
});

export type FeedbackPayload = z.infer<typeof feedbackSchema>;

export async function ensureFeedbackTable() {
  await dbQuery`
    CREATE TABLE IF NOT EXISTS feedback (
      id BIGSERIAL PRIMARY KEY,
      type VARCHAR(32) NOT NULL,
      message TEXT NOT NULL,
      name VARCHAR(200) DEFAULT '',
      email VARCHAR(200) DEFAULT '',
      page_url VARCHAR(500) DEFAULT '',
      locale VARCHAR(8) DEFAULT 'de',
      user_agent VARCHAR(500) DEFAULT '',
      status VARCHAR(32) DEFAULT 'new',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;
}

export async function saveFeedback(data: FeedbackPayload, userAgent: string) {
  await ensureFeedbackTable();
  const rows = (await dbQuery`
    INSERT INTO feedback (type, message, name, email, page_url, locale, user_agent)
    VALUES (
      ${data.type},
      ${data.message},
      ${data.name},
      ${data.email},
      ${data.pageUrl},
      ${data.locale},
      ${userAgent.slice(0, 500)}
    )
    RETURNING id, created_at
  `) as { id: number; created_at: string }[];
  return rows[0];
}
