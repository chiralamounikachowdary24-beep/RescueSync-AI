import { z } from 'zod';

// Public registration NEVER permits super_admin or coordinator roles
export const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['supplier', 'driver']),
  organization: z.string().max(150).optional(),
  phone: z.string().max(30).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const adminCreateUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['super_admin', 'coordinator', 'supplier', 'driver']),
  organization: z.string().max(150).optional(),
  phone: z.string().max(30).optional(),
});
