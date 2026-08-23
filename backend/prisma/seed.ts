/**
 * EduBridge AI — Database Seed Script
 *
 * Populates PostgreSQL with realistic demo data so the application is fully
 * usable and visually complete during a hackathon demo, without hardcoding
 * any numbers into the frontend. Run with: npm run prisma:seed
 */
import { PrismaClient, Role, Language, DifficultyLevel, EducationalLevel, QuestionType, AttemptSource, RiskLevel, DoubtStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "EduBridge@2026"; // Seeded demo accounts only — change for any real deployment.

async function hash(pw: string) {
  return bcrypt.hash(pw, 10);
}

async function main() {
  console.log("Seeding EduBridge AI database...");

  // ------------------------------------------------------------------
  // Clean slate (safe order respecting FKs)
  // ------------------------------------------------------------------
  await prisma.citation.deleteMany();
  await prisma.aiResponse.deleteMany();
  await prisma.doubt.deleteMany();
  await prisma.quizAnswer.deleteMany();
  await prisma.quizAttempt.deleteMany();
  await prisma.studentTopicMastery.deleteMany();
  await prisma.learningRecommendation.deleteMany();
  await prisma.studentRiskScore.deleteMany();
  await prisma.misconception.deleteMany();
  await prisma.classStudent.deleteMany();
  await prisma.class.deleteMany();
  await prisma.question.deleteMany();
  await prisma.documentChunk.deleteMany();
  await prisma.educationalDocument.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.teacherProfile.deleteMany();
  await prisma.user.deleteMany();

  // ------------------------------------------------------------------
  // Subjects & Topics
  // ------------------------------------------------------------------
  const mathematics = await prisma.subject.create({
    data: {
      name: "Mathematics",
      slug: "mathematics",
      description: "Foundational to advanced mathematics: arithmetic, algebra, and geometry.",
      iconName: "Sigma",
      colorHex: "#4F46E5",
    },
  });

  const science = await prisma.subject.create({
    data: {
      name: "Science",
      slug: "science",
      description: "Physics, chemistry, and biology fundamentals for middle and high school.",
      iconName: "FlaskConical",
      colorHex: "#0891B2",
    },
  });

  const [fractions, ratios, algebraBasics, linearEquations, quadraticEquations, geometry] = await Promise.all([
    prisma.topic.create({ data: { subjectId: mathematics.id, name: "Fractions", slug: "fractions", description: "Understanding, comparing, and operating on fractions.", orderIndex: 1, difficultyBase: DifficultyLevel.BEGINNER } }),
    prisma.topic.create({ data: { subjectId: mathematics.id, name: "Ratios & Proportions", slug: "ratios-proportions", description: "Comparing quantities and solving proportional relationships.", orderIndex: 2, difficultyBase: DifficultyLevel.BEGINNER } }),
    prisma.topic.create({ data: { subjectId: mathematics.id, name: "Algebra Basics", slug: "algebra-basics", description: "Variables, expressions, and simplifying algebraic terms.", orderIndex: 3, difficultyBase: DifficultyLevel.INTERMEDIATE } }),
    prisma.topic.create({ data: { subjectId: mathematics.id, name: "Linear Equations", slug: "linear-equations", description: "Solving equations with one variable, including variables on both sides.", orderIndex: 4, difficultyBase: DifficultyLevel.INTERMEDIATE } }),
    prisma.topic.create({ data: { subjectId: mathematics.id, name: "Quadratic Equations", slug: "quadratic-equations", description: "Factoring, completing the square, and the quadratic formula.", orderIndex: 5, difficultyBase: DifficultyLevel.ADVANCED } }),
    prisma.topic.create({ data: { subjectId: mathematics.id, name: "Geometry Fundamentals", slug: "geometry-fundamentals", description: "Angles, triangles, area, and perimeter.", orderIndex: 6, difficultyBase: DifficultyLevel.INTERMEDIATE } }),
  ]);

  await prisma.topic.update({ where: { id: algebraBasics.id }, data: { prerequisiteTopicId: fractions.id } });
  await prisma.topic.update({ where: { id: linearEquations.id }, data: { prerequisiteTopicId: algebraBasics.id } });
  await prisma.topic.update({ where: { id: quadraticEquations.id }, data: { prerequisiteTopicId: linearEquations.id } });

  const [forces, cellBiology, chemicalReactions] = await Promise.all([
    prisma.topic.create({ data: { subjectId: science.id, name: "Forces & Motion", slug: "forces-motion", description: "Newton's laws and basic kinematics.", orderIndex: 1, difficultyBase: DifficultyLevel.INTERMEDIATE } }),
    prisma.topic.create({ data: { subjectId: science.id, name: "Cell Biology", slug: "cell-biology", description: "Structure and function of plant and animal cells.", orderIndex: 2, difficultyBase: DifficultyLevel.BEGINNER } }),
    prisma.topic.create({ data: { subjectId: science.id, name: "Chemical Reactions", slug: "chemical-reactions", description: "Balancing equations and reaction types.", orderIndex: 3, difficultyBase: DifficultyLevel.INTERMEDIATE } }),
  ]);

  // ------------------------------------------------------------------
  // Educational documents (open/public sources — metadata only; no
  // copyrighted text is embedded here. See README for how to ingest
  // real open-license PDFs into the knowledge base.)
  // ------------------------------------------------------------------
  const linearEquationsDoc = await prisma.educationalDocument.create({
    data: {
      title: "NCERT Mathematics: Linear Equations in One Variable (Class 8)",
      authorOrg: "NCERT (National Council of Educational Research and Training)",
      sourceUrl: "https://ncert.nic.in/textbook.php",
      subjectId: mathematics.id,
      license: "NCERT Open Textbook (Government of India, freely available for educational use)",
      status: "READY",
      pageCount: 18,
      chunkCount: 6,
    },
  });

  const fractionsDoc = await prisma.educationalDocument.create({
    data: {
      title: "OpenStax Prealgebra: Fractions",
      authorOrg: "OpenStax / Rice University",
      sourceUrl: "https://openstax.org/details/books/prealgebra-2e",
      subjectId: mathematics.id,
      license: "CC BY 4.0",
      status: "READY",
      pageCount: 22,
      chunkCount: 5,
    },
  });

  const forcesDoc = await prisma.educationalDocument.create({
    data: {
      title: "CK-12 Physical Science: Forces and Newton's Laws",
      authorOrg: "CK-12 Foundation",
      sourceUrl: "https://www.ck12.org/physical-science/",
      subjectId: science.id,
      license: "CC BY-NC 3.0",
      status: "READY",
      pageCount: 14,
      chunkCount: 4,
    },
  });

  // Representative chunks with plausible page/chapter metadata.
  // (Vector embeddings are populated by the AI service's ingestion
  // pipeline at runtime — see ai-service/app/services/ingestion.py.
  // The seed leaves `embedding` NULL; the app treats NULL-embedding
  // chunks as not-yet-indexed for vector search but still usable for
  // demoing document management.)
  const chunkSeed: { docId: string; topicId: string; chunkIndex: number; content: string; pageNumber: number; chapter: string }[] = [
    {
      docId: linearEquationsDoc.id,
      topicId: linearEquations.id,
      chunkIndex: 0,
      content:
        "A linear equation in one variable has the form ax + b = c, where x is the unknown. When the variable appears on both sides of the equation, the goal is to collect all variable terms on one side and all constant terms on the other by adding or subtracting the same quantity from both sides, keeping the equation balanced.",
      pageNumber: 42,
      chapter: "Chapter 2: Linear Equations in One Variable",
    },
    {
      docId: linearEquationsDoc.id,
      topicId: linearEquations.id,
      chunkIndex: 1,
      content:
        "Example: Solve 4x + 5 = 2x + 17. Subtract 2x from both sides to get 2x + 5 = 17. Subtract 5 from both sides to get 2x = 12. Divide both sides by 2 to get x = 6. Always verify by substituting the value back into the original equation.",
      pageNumber: 44,
      chapter: "Chapter 2: Linear Equations in One Variable",
    },
    {
      docId: fractionsDoc.id,
      topicId: fractions.id,
      chunkIndex: 0,
      content:
        "A fraction represents a part of a whole and is written as a numerator over a denominator. To add or subtract fractions, they must share a common denominator. To find a common denominator, use the least common multiple (LCM) of the denominators involved.",
      pageNumber: 15,
      chapter: "Chapter 1: Fractions",
    },
    {
      docId: forcesDoc.id,
      topicId: forces.id,
      chunkIndex: 0,
      content:
        "Newton's Second Law states that the acceleration of an object is directly proportional to the net force acting on it and inversely proportional to its mass, expressed as F = ma. A larger force produces a larger acceleration; a larger mass resists acceleration more.",
      pageNumber: 8,
      chapter: "Unit 1: Forces and Motion",
    },
  ];

  for (const c of chunkSeed) {
    await prisma.documentChunk.create({
      data: {
        documentId: c.docId,
        topicId: c.topicId,
        chunkIndex: c.chunkIndex,
        content: c.content,
        pageNumber: c.pageNumber,
        chapter: c.chapter,
        tokenCount: Math.round(c.content.split(" ").length * 1.3),
      },
    });
  }

  // ------------------------------------------------------------------
  // Users: 1 admin, 2 teachers, 8 students
  // ------------------------------------------------------------------
  const passwordHash = await hash(DEMO_PASSWORD);

  const admin = await prisma.user.create({
    data: {
      email: "admin@edubridge.ai",
      passwordHash,
      fullName: "Asha Verma",
      role: Role.ADMIN,
    },
  });

  const teacherUser1 = await prisma.user.create({
    data: {
      email: "teacher.priya@edubridge.ai",
      passwordHash,
      fullName: "Priya Nair",
      role: Role.TEACHER,
      teacherProfile: { create: { schoolName: "Sunrise Public School", subjectSpecialty: "Mathematics" } },
    },
    include: { teacherProfile: true },
  });

  const teacherUser2 = await prisma.user.create({
    data: {
      email: "teacher.arjun@edubridge.ai",
      passwordHash,
      fullName: "Arjun Mehta",
      role: Role.TEACHER,
      teacherProfile: { create: { schoolName: "Sunrise Public School", subjectSpecialty: "Science" } },
    },
    include: { teacherProfile: true },
  });

  const studentSeedData: {
    email: string;
    fullName: string;
    language: Language;
    level: EducationalLevel;
    difficulty: DifficultyLevel;
    avatarColor: string;
  }[] = [
    { email: "student.aarav@edubridge.ai", fullName: "Aarav Shah", language: Language.ENGLISH, level: EducationalLevel.GRADE_8, difficulty: DifficultyLevel.INTERMEDIATE, avatarColor: "#4F46E5" },
    { email: "student.diya@edubridge.ai", fullName: "Diya Patel", language: Language.GUJARATI, level: EducationalLevel.GRADE_8, difficulty: DifficultyLevel.BEGINNER, avatarColor: "#DB2777" },
    { email: "student.rohan@edubridge.ai", fullName: "Rohan Kumar", language: Language.HINDI, level: EducationalLevel.GRADE_9, difficulty: DifficultyLevel.INTERMEDIATE, avatarColor: "#059669" },
    { email: "student.sneha@edubridge.ai", fullName: "Sneha Joshi", language: Language.ENGLISH, level: EducationalLevel.GRADE_9, difficulty: DifficultyLevel.ADVANCED, avatarColor: "#D97706" },
    { email: "student.karan@edubridge.ai", fullName: "Karan Desai", language: Language.ENGLISH, level: EducationalLevel.GRADE_8, difficulty: DifficultyLevel.BEGINNER, avatarColor: "#7C3AED" },
    { email: "student.meera@edubridge.ai", fullName: "Meera Iyer", language: Language.HINDI, level: EducationalLevel.GRADE_8, difficulty: DifficultyLevel.INTERMEDIATE, avatarColor: "#0891B2" },
    { email: "student.vivaan@edubridge.ai", fullName: "Vivaan Gupta", language: Language.ENGLISH, level: EducationalLevel.GRADE_9, difficulty: DifficultyLevel.BEGINNER, avatarColor: "#DC2626" },
    { email: "student.ananya@edubridge.ai", fullName: "Ananya Reddy", language: Language.GUJARATI, level: EducationalLevel.GRADE_8, difficulty: DifficultyLevel.INTERMEDIATE, avatarColor: "#65A30D" },
  ];

  const students = [];
  for (const s of studentSeedData) {
    const u = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash,
        fullName: s.fullName,
        role: Role.STUDENT,
        studentProfile: {
          create: {
            preferredLanguage: s.language,
            educationalLevel: s.level,
            preferredDifficulty: s.difficulty,
            schoolName: "Sunrise Public School",
            avatarColor: s.avatarColor,
          },
        },
      },
      include: { studentProfile: true },
    });
    students.push(u);
  }

  // ------------------------------------------------------------------
  // Classes
  // ------------------------------------------------------------------
  const mathClass = await prisma.class.create({
    data: {
      teacherId: teacherUser1.teacherProfile!.id,
      name: "Grade 8 — Mathematics A",
      gradeLevel: EducationalLevel.GRADE_8,
      subjectName: "Mathematics",
      joinCode: "MATH8A",
    },
  });

  const scienceClass = await prisma.class.create({
    data: {
      teacherId: teacherUser2.teacherProfile!.id,
      name: "Grade 9 — Science B",
      gradeLevel: EducationalLevel.GRADE_9,
      subjectName: "Science",
      joinCode: "SCI9B",
    },
  });

  for (const u of students) {
    const profile = u.studentProfile!;
    const targetClass = profile.educationalLevel === EducationalLevel.GRADE_8 ? mathClass : scienceClass;
    await prisma.classStudent.create({ data: { classId: targetClass.id, studentId: profile.id } });
  }

  // ------------------------------------------------------------------
  // Questions bank (topic-tagged, multiple difficulty levels)
  // ------------------------------------------------------------------
  type QSeed = { topicId: string; type: QuestionType; difficulty: DifficultyLevel; text: string; options?: string[]; correctAnswer: string; explanation: string; conceptTested: string; isDiagnostic?: boolean };

  const questionSeeds: QSeed[] = [
    // Fractions
    { topicId: fractions.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.BEGINNER, text: "What is 1/2 + 1/4?", options: ["2/6", "3/4", "1/6", "2/4"], correctAnswer: "3/4", explanation: "Convert to a common denominator: 1/2 = 2/4, so 2/4 + 1/4 = 3/4.", conceptTested: "Adding fractions with unlike denominators", isDiagnostic: true },
    { topicId: fractions.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.BEGINNER, text: "Which fraction is equivalent to 2/3?", options: ["4/6", "3/4", "2/6", "5/6"], correctAnswer: "4/6", explanation: "Multiplying numerator and denominator by 2 gives 4/6, an equivalent fraction.", conceptTested: "Equivalent fractions", isDiagnostic: true },
    { topicId: fractions.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.INTERMEDIATE, text: "Simplify 8/12 to lowest terms.", options: ["2/3", "4/6", "3/4", "1/2"], correctAnswer: "2/3", explanation: "The GCD of 8 and 12 is 4. Dividing both by 4 gives 2/3.", conceptTested: "Simplifying fractions" },
    // Ratios
    { topicId: ratios.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.BEGINNER, text: "If the ratio of boys to girls is 3:2 and there are 12 boys, how many girls are there?", options: ["6", "8", "9", "10"], correctAnswer: "8", explanation: "3 parts = 12 boys, so 1 part = 4. Girls = 2 parts = 8.", conceptTested: "Solving ratio problems", isDiagnostic: true },
    // Algebra basics
    { topicId: algebraBasics.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.BEGINNER, text: "Simplify: 3x + 5x", options: ["8x", "15x", "8x^2", "3x^5"], correctAnswer: "8x", explanation: "Like terms with the same variable are combined by adding coefficients: 3x + 5x = 8x.", conceptTested: "Combining like terms", isDiagnostic: true },
    { topicId: algebraBasics.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.INTERMEDIATE, text: "Evaluate 2x + 3 when x = 4.", options: ["11", "9", "14", "8"], correctAnswer: "11", explanation: "Substitute x = 4: 2(4) + 3 = 8 + 3 = 11.", conceptTested: "Evaluating expressions" },
    // Linear equations
    { topicId: linearEquations.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.BEGINNER, text: "Solve for x: x + 7 = 12", options: ["5", "19", "7", "4"], correctAnswer: "5", explanation: "Subtract 7 from both sides: x = 12 - 7 = 5.", conceptTested: "One-step equations", isDiagnostic: true },
    { topicId: linearEquations.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.INTERMEDIATE, text: "Solve for x: 4x + 5 = 2x + 17", options: ["x = 6", "x = 4", "x = 11", "x = 2"], correctAnswer: "x = 6", explanation: "Subtract 2x from both sides: 2x + 5 = 17. Subtract 5: 2x = 12. Divide by 2: x = 6.", conceptTested: "Variables on both sides", isDiagnostic: true },
    { topicId: linearEquations.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.INTERMEDIATE, text: "Solve for x: 3(x - 2) = 9", options: ["x = 5", "x = 3", "x = 7", "x = 1"], correctAnswer: "x = 5", explanation: "Distribute: 3x - 6 = 9. Add 6: 3x = 15. Divide by 3: x = 5.", conceptTested: "Equations with distribution" },
    { topicId: linearEquations.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.ADVANCED, text: "Solve for x: 5x - 3(x + 2) = 4", options: ["x = 5", "x = 2", "x = -5", "x = 10"], correctAnswer: "x = 5", explanation: "Distribute: 5x - 3x - 6 = 4, so 2x - 6 = 4, 2x = 10, x = 5.", conceptTested: "Multi-step equations with distribution" },
    // Quadratic equations
    { topicId: quadraticEquations.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.INTERMEDIATE, text: "Factor: x^2 - 9", options: ["(x-3)(x+3)", "(x-9)(x+1)", "(x-3)^2", "(x+9)(x-1)"], correctAnswer: "(x-3)(x+3)", explanation: "This is a difference of squares: a^2 - b^2 = (a-b)(a+b), with a=x, b=3.", conceptTested: "Difference of squares", isDiagnostic: true },
    { topicId: quadraticEquations.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.ADVANCED, text: "Solve: x^2 - 5x + 6 = 0", options: ["x = 2 or x = 3", "x = 1 or x = 6", "x = -2 or x = -3", "x = 6 only"], correctAnswer: "x = 2 or x = 3", explanation: "Factor as (x-2)(x-3) = 0, so x = 2 or x = 3.", conceptTested: "Factoring quadratics" },
    // Geometry
    { topicId: geometry.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.BEGINNER, text: "What is the sum of interior angles in a triangle?", options: ["180°", "360°", "90°", "270°"], correctAnswer: "180°", explanation: "The interior angles of any triangle always sum to 180 degrees.", conceptTested: "Triangle angle sum", isDiagnostic: true },
    // Science: Forces
    { topicId: forces.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.BEGINNER, text: "According to Newton's First Law, an object at rest will:", options: ["Stay at rest unless acted on by a force", "Always start moving eventually", "Speed up on its own", "Slow down on its own"], correctAnswer: "Stay at rest unless acted on by a force", explanation: "Newton's First Law (inertia) states objects remain in their state of motion unless acted on by a net external force.", conceptTested: "Newton's First Law", isDiagnostic: true },
    { topicId: forces.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.INTERMEDIATE, text: "A 10 kg object accelerates at 2 m/s². What net force acts on it?", options: ["20 N", "5 N", "12 N", "0.2 N"], correctAnswer: "20 N", explanation: "Using F = ma: F = 10 kg × 2 m/s² = 20 N.", conceptTested: "Newton's Second Law (F=ma)" },
    // Cell biology
    { topicId: cellBiology.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.BEGINNER, text: "Which organelle is known as the powerhouse of the cell?", options: ["Mitochondria", "Nucleus", "Ribosome", "Golgi apparatus"], correctAnswer: "Mitochondria", explanation: "Mitochondria generate ATP through cellular respiration, earning the nickname 'powerhouse of the cell'.", conceptTested: "Cell organelles", isDiagnostic: true },
    // Chemical reactions
    { topicId: chemicalReactions.id, type: QuestionType.MULTIPLE_CHOICE, difficulty: DifficultyLevel.INTERMEDIATE, text: "Balance: __ H2 + __ O2 -> __ H2O", options: ["2, 1, 2", "1, 1, 1", "2, 2, 2", "1, 2, 1"], correctAnswer: "2, 1, 2", explanation: "2H2 + O2 -> 2H2O balances 4 hydrogen and 2 oxygen atoms on each side.", conceptTested: "Balancing chemical equations", isDiagnostic: true },
  ];

  const createdQuestions: { id: string; topicId: string; difficulty: DifficultyLevel }[] = [];
  for (const q of questionSeeds) {
    const created = await prisma.question.create({
      data: {
        topicId: q.topicId,
        type: q.type,
        difficulty: q.difficulty,
        text: q.text,
        options: q.options ? q.options : undefined,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        conceptTested: q.conceptTested,
        isDiagnostic: q.isDiagnostic ?? false,
      },
    });
    createdQuestions.push({ id: created.id, topicId: created.topicId, difficulty: created.difficulty });
  }

  // ------------------------------------------------------------------
  // Mastery + Quiz Attempts (varied per student to create a realistic
  // distribution of strong / average / struggling students)
  // ------------------------------------------------------------------
  const topicsList = [fractions, ratios, algebraBasics, linearEquations, quadraticEquations, geometry, forces, cellBiology, chemicalReactions];

  // Profiles: index-based archetypes for demo realism
  // 0 Aarav: steady performer
  // 1 Diya: struggling in linear equations (HIGH RISK demo case)
  // 2 Rohan: average, improving
  // 3 Sneha: advanced/high performer
  // 4 Karan: struggling broadly, inactive recently (HIGH RISK demo case)
  // 5 Meera: average
  // 6 Vivaan: MEDIUM risk, weak prerequisite
  // 7 Ananya: strong in most, weak in geometry

  const masteryPlan: Record<number, Record<string, { mastery: number; attempts: number; correct: number; consecutiveWrong: number }>> = {
    0: { [fractions.id]: { mastery: 88, attempts: 8, correct: 7, consecutiveWrong: 0 }, [algebraBasics.id]: { mastery: 75, attempts: 6, correct: 4, consecutiveWrong: 0 }, [linearEquations.id]: { mastery: 66, attempts: 5, correct: 3, consecutiveWrong: 0 } },
    1: { [fractions.id]: { mastery: 60, attempts: 6, correct: 3, consecutiveWrong: 1 }, [algebraBasics.id]: { mastery: 45, attempts: 6, correct: 2, consecutiveWrong: 2 }, [linearEquations.id]: { mastery: 31, attempts: 7, correct: 2, consecutiveWrong: 4 } },
    2: { [fractions.id]: { mastery: 70, attempts: 5, correct: 3, consecutiveWrong: 0 }, [ratios.id]: { mastery: 64, attempts: 4, correct: 2, consecutiveWrong: 0 }, [algebraBasics.id]: { mastery: 58, attempts: 5, correct: 3, consecutiveWrong: 1 } },
    3: { [algebraBasics.id]: { mastery: 92, attempts: 6, correct: 6, consecutiveWrong: 0 }, [linearEquations.id]: { mastery: 89, attempts: 7, correct: 6, consecutiveWrong: 0 }, [quadraticEquations.id]: { mastery: 81, attempts: 5, correct: 4, consecutiveWrong: 0 } },
    4: { [fractions.id]: { mastery: 42, attempts: 7, correct: 3, consecutiveWrong: 2 }, [algebraBasics.id]: { mastery: 35, attempts: 6, correct: 2, consecutiveWrong: 3 }, [linearEquations.id]: { mastery: 27, attempts: 6, correct: 1, consecutiveWrong: 4 } },
    5: { [fractions.id]: { mastery: 73, attempts: 5, correct: 3, consecutiveWrong: 0 }, [forces.id]: { mastery: 67, attempts: 4, correct: 3, consecutiveWrong: 0 } },
    6: { [fractions.id]: { mastery: 55, attempts: 5, correct: 2, consecutiveWrong: 1 }, [algebraBasics.id]: { mastery: 39, attempts: 6, correct: 2, consecutiveWrong: 3 } },
    7: { [algebraBasics.id]: { mastery: 84, attempts: 6, correct: 5, consecutiveWrong: 0 }, [linearEquations.id]: { mastery: 78, attempts: 5, correct: 4, consecutiveWrong: 0 }, [geometry.id]: { mastery: 48, attempts: 4, correct: 2, consecutiveWrong: 1 } },
  };

  for (let i = 0; i < students.length; i++) {
    const plan = masteryPlan[i];
    if (!plan) continue;
    for (const [topicId, stats] of Object.entries(plan)) {
      await prisma.studentTopicMastery.create({
        data: {
          userId: students[i].id,
          topicId,
          masteryPercent: stats.mastery,
          attemptsCount: stats.attempts,
          correctCount: stats.correct,
          consecutiveWrong: stats.consecutiveWrong,
          lastAttemptAt: new Date(Date.now() - i * 36 * 60 * 60 * 1000),
        },
      });

      // Create a representative quiz attempt per topic-mastery record
      const topicQuestions = createdQuestions.filter((q) => q.topicId === topicId).slice(0, 3);
      if (topicQuestions.length === 0) continue;

      const attempt = await prisma.quizAttempt.create({
        data: {
          userId: students[i].id,
          source: AttemptSource.PRACTICE,
          topicId,
          totalQuestions: topicQuestions.length,
          correctCount: Math.min(topicQuestions.length, Math.round((stats.mastery / 100) * topicQuestions.length)),
          scorePercent: stats.mastery,
          durationSeconds: 240 + i * 15,
          startedAt: new Date(Date.now() - (i + 1) * 24 * 60 * 60 * 1000),
          completedAt: new Date(Date.now() - (i + 1) * 24 * 60 * 60 * 1000 + 5 * 60 * 1000),
        },
      });

      for (let qi = 0; qi < topicQuestions.length; qi++) {
        const isCorrect = qi < Math.round((stats.mastery / 100) * topicQuestions.length);
        const q = createdQuestions.find((c) => c.id === topicQuestions[qi].id)!;
        const fullQ = questionSeeds.find((qs) => qs.topicId === q.topicId);
        await prisma.quizAnswer.create({
          data: {
            attemptId: attempt.id,
            questionId: topicQuestions[qi].id,
            studentAnswer: isCorrect ? (fullQ?.correctAnswer ?? "N/A") : "incorrect-option",
            isCorrect,
            timeSpentSeconds: 30 + qi * 10,
          },
        });
      }
    }
  }

  // ------------------------------------------------------------------
  // Doubts + AI Responses + Citations (a few realistic demo threads)
  // ------------------------------------------------------------------
  const doubt1 = await prisma.doubt.create({
    data: {
      userId: students[1].id, // Diya — struggling in linear equations
      topicId: linearEquations.id,
      questionText: "I don't understand how equations with variables on both sides work.",
      language: Language.ENGLISH,
      requestedDifficulty: DifficultyLevel.BEGINNER,
      status: DoubtStatus.ANSWERED,
    },
  });

  const aiResponse1 = await prisma.aiResponse.create({
    data: {
      doubtId: doubt1.id,
      explanationText:
        "Great question! When a variable like x appears on both sides of an equation, your goal is to gather all the x-terms on one side and all the plain numbers on the other, while keeping both sides equal (like a balanced scale).\n\nStep 1: Start with 4x + 5 = 2x + 17.\nStep 2: Subtract 2x from both sides so x only appears on one side: 2x + 5 = 17.\nStep 3: Subtract 5 from both sides to isolate the x-term: 2x = 12.\nStep 4: Divide both sides by 2: x = 6.\nStep 5: Check your work by substituting x = 6 back into the original equation: 4(6)+5 = 29 and 2(6)+17 = 29. Both sides match, so x = 6 is correct.\n\nThe key idea: whatever you do to one side of the equation, you must do to the other side too, to keep it balanced.",
      hadSufficientContext: true,
      modelUsed: "gemini-1.5-flash",
      language: Language.ENGLISH,
      difficulty: DifficultyLevel.BEGINNER,
    },
  });

  await prisma.citation.create({
    data: {
      aiResponseId: aiResponse1.id,
      sourceTitle: "NCERT Mathematics: Linear Equations in One Variable (Class 8)",
      authorOrg: "NCERT (National Council of Educational Research and Training)",
      pageNumber: 42,
      sourceUrl: "https://ncert.nic.in/textbook.php",
      snippet: "When the variable appears on both sides of the equation, collect all variable terms on one side and constants on the other by performing the same operation on both sides.",
    },
  });
  await prisma.citation.create({
    data: {
      aiResponseId: aiResponse1.id,
      sourceTitle: "NCERT Mathematics: Linear Equations in One Variable (Class 8)",
      authorOrg: "NCERT (National Council of Educational Research and Training)",
      pageNumber: 44,
      sourceUrl: "https://ncert.nic.in/textbook.php",
      snippet: "Worked example solving 4x + 5 = 2x + 17 step-by-step, arriving at x = 6.",
    },
  });

  const doubt2 = await prisma.doubt.create({
    data: {
      userId: students[0].id,
      topicId: fractions.id,
      questionText: "Why do I need a common denominator to add fractions?",
      language: Language.ENGLISH,
      requestedDifficulty: DifficultyLevel.INTERMEDIATE,
      status: DoubtStatus.ANSWERED,
    },
  });

  const aiResponse2 = await prisma.aiResponse.create({
    data: {
      doubtId: doubt2.id,
      explanationText:
        "Fractions represent equal-sized pieces of a whole, but the denominator tells you how big each piece is. If two fractions have different denominators, their pieces are different sizes, so you can't directly add the numerators.\n\nA common denominator rewrites both fractions using same-sized pieces, so the numerators become directly comparable and addable. For example, 1/2 and 1/4: 1/2 = 2/4, which uses quarters, the same size piece as 1/4. Now 2/4 + 1/4 = 3/4.",
      hadSufficientContext: true,
      modelUsed: "gemini-1.5-flash",
      language: Language.ENGLISH,
      difficulty: DifficultyLevel.INTERMEDIATE,
    },
  });

  await prisma.citation.create({
    data: {
      aiResponseId: aiResponse2.id,
      sourceTitle: "OpenStax Prealgebra: Fractions",
      authorOrg: "OpenStax / Rice University",
      pageNumber: 15,
      sourceUrl: "https://openstax.org/details/books/prealgebra-2e",
      snippet: "To add or subtract fractions, they must share a common denominator, typically the least common multiple of the denominators.",
    },
  });

  // A doubt where the knowledge base has insufficient coverage (demonstrates
  // honest "not found" behavior instead of fabricated sources).
  const doubt3 = await prisma.doubt.create({
    data: {
      userId: students[3].id,
      topicId: quadraticEquations.id,
      questionText: "Can you explain the derivation of the quadratic formula using complex numbers?",
      language: Language.ENGLISH,
      requestedDifficulty: DifficultyLevel.ADVANCED,
      status: DoubtStatus.NEEDS_REVIEW,
    },
  });
  await prisma.aiResponse.create({
    data: {
      doubtId: doubt3.id,
      explanationText:
        "I wasn't able to find sufficient supporting material in the current knowledge base to give you a fully grounded, cited explanation of this specific derivation. Rather than guessing or inventing a source, I'd recommend asking your teacher to review this topic, or an administrator can add a relevant open-license reference document so I can answer this with proper citations next time.",
      hadSufficientContext: false,
      modelUsed: "gemini-1.5-flash",
      language: Language.ENGLISH,
      difficulty: DifficultyLevel.ADVANCED,
    },
  });

  // ------------------------------------------------------------------
  // Learning Recommendations
  // ------------------------------------------------------------------
  await prisma.learningRecommendation.createMany({
    data: [
      { userId: students[1].id, topicName: "Linear Equations", reason: "Mastery is at 31%, below the 40% threshold for this topic.", actionLabel: "Practice Linear Equations", actionType: "PRACTICE", priority: 1 },
      { userId: students[1].id, topicName: "Algebra Basics", reason: "Linear Equations depends on this prerequisite, which is also below target.", actionLabel: "Review Algebra Basics", actionType: "REVIEW", priority: 2 },
      { userId: students[4].id, topicName: "Linear Equations", reason: "Four consecutive incorrect attempts detected.", actionLabel: "Watch step-by-step walkthrough", actionType: "AI_TUTOR", priority: 1 },
      { userId: students[0].id, topicName: "Linear Equations", reason: "You're close to your next mastery milestone — a little more practice will push you past 70%.", actionLabel: "Practice Linear Equations", actionType: "PRACTICE", priority: 3 },
      { userId: students[7].id, topicName: "Geometry Fundamentals", reason: "Mastery is at 48%, noticeably lower than your other topics.", actionLabel: "Practice Geometry", actionType: "PRACTICE", priority: 2 },
    ],
  });

  // ------------------------------------------------------------------
  // Risk Scores (explainable, deterministic — see riskEngine.service.ts)
  // ------------------------------------------------------------------
  await prisma.studentRiskScore.createMany({
    data: [
      {
        userId: students[1].id,
        riskLevel: RiskLevel.HIGH,
        riskScore: 78,
        averageScore: 45.3,
        weakestTopic: "Linear Equations",
        reasons: [
          "Average quiz score is 45%, below the 50% risk threshold.",
          "Linear Equations mastery is 31%, the lowest among tracked topics.",
          "4 consecutive incorrect attempts recorded in Linear Equations.",
          "Algebra Basics (a prerequisite) is also below target at 45%.",
        ],
      },
      {
        userId: students[4].id,
        riskLevel: RiskLevel.HIGH,
        riskScore: 82,
        averageScore: 38.0,
        weakestTopic: "Linear Equations",
        reasons: [
          "Average quiz score is 38%, well below the 50% risk threshold.",
          "Linear Equations mastery is 27%, the lowest recorded value in this class.",
          "4 consecutive incorrect attempts recorded in Linear Equations.",
          "No practice activity in the last 5 days, indicating disengagement.",
        ],
      },
      {
        userId: students[6].id,
        riskLevel: RiskLevel.MEDIUM,
        riskScore: 52,
        averageScore: 55.0,
        weakestTopic: "Algebra Basics",
        reasons: [
          "Algebra Basics mastery is 39%, below the 40% threshold.",
          "3 consecutive incorrect attempts recorded in Algebra Basics.",
          "Fractions (a prerequisite) mastery is only 55%, moderately low.",
        ],
      },
      {
        userId: students[2].id,
        riskLevel: RiskLevel.MEDIUM,
        riskScore: 44,
        averageScore: 62.0,
        weakestTopic: "Algebra Basics",
        reasons: [
          "Algebra Basics mastery is 58%, trending slightly below class average.",
          "1 consecutive incorrect attempt recorded, not yet a strong signal.",
        ],
      },
      {
        userId: students[0].id,
        riskLevel: RiskLevel.LOW,
        riskScore: 18,
        averageScore: 76.3,
        weakestTopic: "Linear Equations",
        reasons: [
          "Average quiz score is 76%, comfortably above the risk threshold.",
          "No consecutive incorrect attempts recorded.",
          "Consistent recent activity across multiple topics.",
        ],
      },
      {
        userId: students[3].id,
        riskLevel: RiskLevel.LOW,
        riskScore: 8,
        averageScore: 87.3,
        weakestTopic: "Quadratic Equations",
        reasons: [
          "Average quiz score is 87%, well above the risk threshold.",
          "No consecutive incorrect attempts recorded in any tracked topic.",
        ],
      },
      {
        userId: students[5].id,
        riskLevel: RiskLevel.LOW,
        riskScore: 22,
        averageScore: 70.0,
        weakestTopic: "Fractions",
        reasons: [
          "Average quiz score is 70%, above the risk threshold.",
          "No consecutive incorrect attempts recorded.",
        ],
      },
      {
        userId: students[7].id,
        riskLevel: RiskLevel.LOW,
        riskScore: 26,
        averageScore: 70.0,
        weakestTopic: "Geometry Fundamentals",
        reasons: [
          "Average quiz score is 70%, above the risk threshold.",
          "Geometry Fundamentals mastery of 48% is a minor watch-point but not yet critical.",
        ],
      },
    ],
  });

  // ------------------------------------------------------------------
  // Misconceptions (teacher-facing pattern detection)
  // ------------------------------------------------------------------
  await prisma.misconception.createMany({
    data: [
      {
        topicId: linearEquations.id,
        topicName: "Linear Equations",
        description: "Students subtract a term from only one side of the equation instead of both, breaking the balance.",
        incorrectPattern: "For 4x + 5 = 2x + 17, several students compute 4x = 2x + 12 by subtracting 5 from only the left side.",
        affectedStudentCount: 3,
        interventionSuggestion: "Reinforce the 'balance scale' analogy: any operation performed on one side must be mirrored exactly on the other side. A short guided practice set on isolating variables step-by-step is recommended.",
      },
      {
        topicId: algebraBasics.id,
        topicName: "Algebra Basics",
        description: "Students combine unlike terms, such as adding a coefficient term to a constant (e.g., treating 3x + 5 as 8x).",
        incorrectPattern: "3x + 5 simplified incorrectly to 8x in multiple submissions.",
        affectedStudentCount: 4,
        interventionSuggestion: "Introduce a visual sorting activity (grouping 'x blocks' vs. 'unit blocks') before returning to symbolic notation. Emphasize that only terms with the same variable and exponent can be combined.",
      },
      {
        topicId: fractions.id,
        topicName: "Fractions",
        description: "Students add numerators and denominators directly without finding a common denominator (e.g., 1/2 + 1/4 computed as 2/6).",
        incorrectPattern: "1/2 + 1/4 answered as 2/6 instead of 3/4.",
        affectedStudentCount: 2,
        interventionSuggestion: "Use fraction bar visuals to show why denominators represent piece size and must match before numerators can be combined.",
      },
    ],
  });

  console.log("Seed complete.");
  console.log("----------------------------------------------------------");
  console.log("Demo accounts (all use the same password):");
  console.log(`  Password for all demo accounts: ${DEMO_PASSWORD}`);
  console.log("  Admin:   admin@edubridge.ai");
  console.log("  Teacher: teacher.priya@edubridge.ai  (Mathematics, Grade 8A)");
  console.log("  Teacher: teacher.arjun@edubridge.ai  (Science, Grade 9B)");
  console.log("  Student: student.aarav@edubridge.ai  (steady performer)");
  console.log("  Student: student.diya@edubridge.ai   (HIGH RISK demo case)");
  console.log("  Student: student.karan@edubridge.ai  (HIGH RISK demo case)");
  console.log("  Student: student.sneha@edubridge.ai  (advanced performer)");
  console.log("  ...and 4 more students with varied mastery profiles.");
  console.log("----------------------------------------------------------");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
