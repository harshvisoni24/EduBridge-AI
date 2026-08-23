import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import { riskEngineService } from "./riskEngine.service";
import crypto from "crypto";

export const teacherService = {
  async getTeacherProfile(userId: string) {
    const profile = await prisma.teacherProfile.findUnique({ where: { userId } });
    if (!profile) throw AppError.notFound("Teacher profile not found");
    return profile;
  },

  async listClasses(userId: string) {
    const profile = await this.getTeacherProfile(userId);
    return prisma.class.findMany({
      where: { teacherId: profile.id },
      include: { students: { include: { student: { include: { user: true } } } } },
      orderBy: { createdAt: "desc" },
    });
  },

  async createClass(userId: string, data: { name: string; gradeLevel: string; subjectName?: string }) {
    const profile = await this.getTeacherProfile(userId);
    const joinCode = crypto.randomBytes(3).toString("hex").toUpperCase();
    return prisma.class.create({
      data: {
        teacherId: profile.id,
        name: data.name,
        gradeLevel: data.gradeLevel as any,
        subjectName: data.subjectName,
        joinCode,
      },
    });
  },

  async getClassStudents(userId: string, classId: string) {
    const profile = await this.getTeacherProfile(userId);
    const cls = await prisma.class.findFirst({ where: { id: classId, teacherId: profile.id } });
    if (!cls) throw AppError.notFound("Class not found");

    const classStudents = await prisma.classStudent.findMany({
      where: { classId },
      include: { student: { include: { user: true } } },
    });

    const results = await Promise.all(
      classStudents.map(async (cs) => {
        const userId = cs.student.user.id;
        const [mastery, latestRisk, attempts] = await Promise.all([
          prisma.studentTopicMastery.findMany({ where: { userId }, include: { topic: true } }),
          prisma.studentRiskScore.findFirst({ where: { userId }, orderBy: { computedAt: "desc" } }),
          prisma.quizAttempt.findMany({ where: { userId }, orderBy: { startedAt: "desc" }, take: 10 }),
        ]);
        const avgScore =
          attempts.length > 0 ? attempts.reduce((s, a) => s + a.scorePercent, 0) / attempts.length : null;
        return {
          studentId: cs.student.id,
          userId,
          fullName: cs.student.user.fullName,
          email: cs.student.user.email,
          avatarColor: cs.student.avatarColor,
          overallMastery:
            mastery.length > 0 ? mastery.reduce((s, m) => s + m.masteryPercent, 0) / mastery.length : 0,
          averageScore: avgScore,
          riskLevel: latestRisk?.riskLevel ?? "LOW",
          riskScore: latestRisk?.riskScore ?? 0,
        };
      })
    );

    return { class: cls, students: results };
  },

  async getStudentDetail(userId: string, studentUserId: string) {
    // Verify the teacher has this student in one of their classes
    const profile = await this.getTeacherProfile(userId);
    const owns = await prisma.classStudent.findFirst({
      where: {
        student: { userId: studentUserId },
        class: { teacherId: profile.id },
      },
    });
    if (!owns) throw AppError.forbidden("This student is not in one of your classes");

    const [user, mastery, riskHistory, doubts, attempts] = await Promise.all([
      prisma.user.findUnique({ where: { id: studentUserId }, include: { studentProfile: true } }),
      prisma.studentTopicMastery.findMany({ where: { userId: studentUserId }, include: { topic: true } }),
      prisma.studentRiskScore.findMany({ where: { userId: studentUserId }, orderBy: { computedAt: "desc" }, take: 5 }),
      prisma.doubt.findMany({ where: { userId: studentUserId }, include: { topic: true }, orderBy: { createdAt: "desc" }, take: 10 }),
      prisma.quizAttempt.findMany({ where: { userId: studentUserId }, orderBy: { startedAt: "desc" }, take: 20, include: { topic: true } }),
    ]);

    if (!user) throw AppError.notFound("Student not found");

    return { user, mastery, riskHistory, doubts, attempts };
  },

  async getRiskOverview(userId: string) {
    const profile = await this.getTeacherProfile(userId);
    const classes = await prisma.class.findMany({
      where: { teacherId: profile.id },
      include: { students: { include: { student: { include: { user: true } } } } },
    });

    const studentUserIds = classes.flatMap((c) => c.students.map((s) => s.student.userId));
    const uniqueIds = [...new Set(studentUserIds)];

    const risks = await Promise.all(
      uniqueIds.map(async (id) => {
        const latest = await prisma.studentRiskScore.findFirst({ where: { userId: id }, orderBy: { computedAt: "desc" } });
        const user = await prisma.user.findUnique({ where: { id } });
        return { userId: id, fullName: user?.fullName, risk: latest };
      })
    );

    const highRisk = risks.filter((r) => r.risk?.riskLevel === "HIGH");
    const mediumRisk = risks.filter((r) => r.risk?.riskLevel === "MEDIUM");
    const lowRisk = risks.filter((r) => r.risk?.riskLevel === "LOW");

    return { highRisk, mediumRisk, lowRisk, total: uniqueIds.length };
  },

  async recomputeRiskForClass(userId: string, classId: string) {
    const profile = await this.getTeacherProfile(userId);
    const cls = await prisma.class.findFirst({ where: { id: classId, teacherId: profile.id }, include: { students: true } });
    if (!cls) throw AppError.notFound("Class not found");

    const results = await Promise.all(
      cls.students.map(async (s) => {
        const student = await prisma.studentProfile.findUnique({ where: { id: s.studentId } });
        if (!student) return null;
        return riskEngineService.computeForStudent(student.userId);
      })
    );
    return results.filter(Boolean);
  },

  async getMisconceptions(subjectId?: string) {
    return prisma.misconception.findMany({
      orderBy: { affectedStudentCount: "desc" },
      take: 20,
    });
  },
};
