import { prisma } from "../config/prisma";
import { hashPassword, comparePassword, signToken } from "../utils/auth.util";
import { AppError } from "../utils/AppError";
import { Role, Language, EducationalLevel } from "@prisma/client";

interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  role: Role;
  preferredLanguage?: Language;
  educationalLevel?: EducationalLevel;
  schoolName?: string;
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw AppError.conflict("An account with this email already exists.");

    const passwordHash = await hashPassword(input.password);

    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        role: input.role,
        ...(input.role === "STUDENT"
          ? {
              studentProfile: {
                create: {
                  preferredLanguage: input.preferredLanguage ?? "ENGLISH",
                  educationalLevel: input.educationalLevel ?? "GRADE_8",
                  schoolName: input.schoolName,
                },
              },
            }
          : {}),
        ...(input.role === "TEACHER"
          ? { teacherProfile: { create: { schoolName: input.schoolName } } }
          : {}),
      },
      include: { studentProfile: true, teacherProfile: true },
    });

    const token = signToken({ userId: user.id, role: user.role, email: user.email });
    return { user: sanitizeUser(user), token };
  },

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { studentProfile: true, teacherProfile: true },
    });
    if (!user || !user.isActive) throw AppError.unauthorized("Invalid email or password.");

    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) throw AppError.unauthorized("Invalid email or password.");

    const token = signToken({ userId: user.id, role: user.role, email: user.email });
    return { user: sanitizeUser(user), token };
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { studentProfile: true, teacherProfile: true },
    });
    if (!user) throw AppError.notFound("User not found");
    return sanitizeUser(user);
  },
};

function sanitizeUser(user: any) {
  const { passwordHash, ...rest } = user;
  return rest;
}
