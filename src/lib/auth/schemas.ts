import { z } from "zod";

// Auth so'rovlari uchun tekshiruv sxemalari (server va forma uchun umumiy).
// Xabarlar — tarjima kalitlari (auth.err.*), brauzerda joriy tilga o'giriladi.
export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("auth.err.email").max(254),
  password: z.string().min(1, "auth.err.passwordRequired").max(128),
});

export const RegisterSchema = z.object({
  email: z.string().trim().toLowerCase().email("auth.err.email").max(254),
  password: z
    .string()
    .min(8, "auth.err.passwordShort")
    .max(128, "auth.err.passwordLong")
    .regex(/[A-Za-z]/, "auth.err.passwordLetter")
    .regex(/[0-9]/, "auth.err.passwordDigit"),
  name: z.string().trim().max(60).optional().nullable(),
});
