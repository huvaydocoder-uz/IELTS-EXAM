import { z } from "zod";

// Auth so'rovlari uchun tekshiruv sxemalari (server va forma uchun umumiy)
export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email noto'g'ri").max(254),
  password: z.string().min(1, "Parolni kiriting").max(128),
});

export const RegisterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email noto'g'ri").max(254),
  password: z
    .string()
    .min(8, "Parol kamida 8 belgidan iborat bo'lsin")
    .max(128, "Parol juda uzun")
    .regex(/[A-Za-z]/, "Parolda kamida bitta harf bo'lsin")
    .regex(/[0-9]/, "Parolda kamida bitta raqam bo'lsin"),
  name: z.string().trim().max(60).optional().nullable(),
});
