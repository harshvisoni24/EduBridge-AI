-- ============================================================================
-- EduBridge AI — Initial migration
-- Creates all enums, tables, foreign keys, and indexes.
-- Embeddings are stored as plain Postgres float arrays (double precision[])
-- instead of a pgvector column, so no server-side extension is required.
-- Similarity search is done in the Python AI service with numpy.
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE "Role" AS ENUM ('STUDENT', 'TEACHER', 'ADMIN');
CREATE TYPE "Language" AS ENUM ('ENGLISH', 'HINDI', 'GUJARATI');
CREATE TYPE "DifficultyLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');
CREATE TYPE "EducationalLevel" AS ENUM ('GRADE_6', 'GRADE_7', 'GRADE_8', 'GRADE_9', 'GRADE_10', 'GRADE_11', 'GRADE_12');
CREATE TYPE "QuestionType" AS ENUM ('MULTIPLE_CHOICE', 'SHORT_ANSWER', 'TRUE_FALSE');
CREATE TYPE "RiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE "DoubtStatus" AS ENUM ('OPEN', 'ANSWERED', 'NEEDS_REVIEW');
CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'PROCESSING', 'READY', 'FAILED');
CREATE TYPE "AttemptSource" AS ENUM ('DIAGNOSTIC', 'PRACTICE', 'QUIZ');

-- ============================================================================
-- USERS & PROFILES
-- ============================================================================

CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_role_idx" ON "users"("role");

CREATE TABLE "student_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "preferredLanguage" "Language" NOT NULL DEFAULT 'ENGLISH',
    "educationalLevel" "EducationalLevel" NOT NULL DEFAULT 'GRADE_8',
    "preferredDifficulty" "DifficultyLevel" NOT NULL DEFAULT 'INTERMEDIATE',
    "schoolName" TEXT,
    "avatarColor" TEXT NOT NULL DEFAULT '#4F46E5',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "student_profiles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "student_profiles_userId_key" ON "student_profiles"("userId");

CREATE TABLE "teacher_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "schoolName" TEXT,
    "subjectSpecialty" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "teacher_profiles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "teacher_profiles_userId_key" ON "teacher_profiles"("userId");

-- ============================================================================
-- CURRICULUM
-- ============================================================================

CREATE TABLE "subjects" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "iconName" TEXT NOT NULL DEFAULT 'BookOpen',
    "colorHex" TEXT NOT NULL DEFAULT '#4F46E5',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "subjects_name_key" ON "subjects"("name");
CREATE UNIQUE INDEX "subjects_slug_key" ON "subjects"("slug");

CREATE TABLE "topics" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "difficultyBase" "DifficultyLevel" NOT NULL DEFAULT 'INTERMEDIATE',
    "prerequisiteTopicId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "topics_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "topics_subjectId_slug_key" ON "topics"("subjectId", "slug");
CREATE INDEX "topics_subjectId_idx" ON "topics"("subjectId");

-- ============================================================================
-- KNOWLEDGE BASE
-- ============================================================================

CREATE TABLE "educational_documents" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "authorOrg" TEXT,
    "sourceUrl" TEXT,
    "subjectId" TEXT,
    "license" TEXT DEFAULT 'Public/Open Educational Resource',
    "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING',
    "originalFilename" TEXT,
    "storagePath" TEXT,
    "pageCount" INTEGER,
    "chunkCount" INTEGER NOT NULL DEFAULT 0,
    "ingestErrorMessage" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "educational_documents_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "educational_documents_status_idx" ON "educational_documents"("status");

CREATE TABLE "document_chunks" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "topicId" TEXT,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "pageNumber" INTEGER,
    "chapter" TEXT,
    "tokenCount" INTEGER,
    "embedding" DOUBLE PRECISION[] NOT NULL DEFAULT ARRAY[]::DOUBLE PRECISION[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "document_chunks_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "document_chunks_documentId_idx" ON "document_chunks"("documentId");
CREATE INDEX "document_chunks_topicId_idx" ON "document_chunks"("topicId");
-- No vector index needed: similarity search runs in Python (numpy) over
-- candidate rows fetched from this table, appropriate for a hackathon-scale
-- corpus. If the corpus grows large, this table can add a real ANN index
-- later (e.g. by installing pgvector) without changing the application code
-- much beyond the retrieval query.

-- ============================================================================
-- QUESTIONS, QUIZZES, ATTEMPTS
-- ============================================================================

CREATE TABLE "questions" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "type" "QuestionType" NOT NULL DEFAULT 'MULTIPLE_CHOICE',
    "difficulty" "DifficultyLevel" NOT NULL DEFAULT 'INTERMEDIATE',
    "text" TEXT NOT NULL,
    "options" JSONB,
    "correctAnswer" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "conceptTested" TEXT,
    "isAiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "isDiagnostic" BOOLEAN NOT NULL DEFAULT false,
    "generatedForUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "questions_topicId_idx" ON "questions"("topicId");
CREATE INDEX "questions_isDiagnostic_idx" ON "questions"("isDiagnostic");

CREATE TABLE "quiz_attempts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "source" "AttemptSource" NOT NULL DEFAULT 'PRACTICE',
    "topicId" TEXT,
    "totalQuestions" INTEGER NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "scorePercent" DOUBLE PRECISION NOT NULL,
    "durationSeconds" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "quiz_attempts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "quiz_attempts_userId_idx" ON "quiz_attempts"("userId");
CREATE INDEX "quiz_attempts_topicId_idx" ON "quiz_attempts"("topicId");

CREATE TABLE "quiz_answers" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "studentAnswer" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "timeSpentSeconds" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quiz_answers_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "quiz_answers_attemptId_idx" ON "quiz_answers"("attemptId");
CREATE INDEX "quiz_answers_questionId_idx" ON "quiz_answers"("questionId");

-- ============================================================================
-- MASTERY
-- ============================================================================

CREATE TABLE "student_topic_mastery" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "masteryPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "attemptsCount" INTEGER NOT NULL DEFAULT 0,
    "correctCount" INTEGER NOT NULL DEFAULT 0,
    "consecutiveWrong" INTEGER NOT NULL DEFAULT 0,
    "lastAttemptAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "student_topic_mastery_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "student_topic_mastery_userId_topicId_key" ON "student_topic_mastery"("userId", "topicId");
CREATE INDEX "student_topic_mastery_userId_idx" ON "student_topic_mastery"("userId");
CREATE INDEX "student_topic_mastery_topicId_idx" ON "student_topic_mastery"("topicId");

-- ============================================================================
-- AI DOUBT SOLVING
-- ============================================================================

CREATE TABLE "doubts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topicId" TEXT,
    "questionText" TEXT NOT NULL,
    "language" "Language" NOT NULL DEFAULT 'ENGLISH',
    "requestedDifficulty" "DifficultyLevel" NOT NULL DEFAULT 'INTERMEDIATE',
    "status" "DoubtStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "doubts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "doubts_userId_idx" ON "doubts"("userId");

CREATE TABLE "ai_responses" (
    "id" TEXT NOT NULL,
    "doubtId" TEXT NOT NULL,
    "explanationText" TEXT NOT NULL,
    "hadSufficientContext" BOOLEAN NOT NULL DEFAULT true,
    "modelUsed" TEXT,
    "language" "Language" NOT NULL DEFAULT 'ENGLISH',
    "difficulty" "DifficultyLevel" NOT NULL DEFAULT 'INTERMEDIATE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_responses_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ai_responses_doubtId_key" ON "ai_responses"("doubtId");

CREATE TABLE "citations" (
    "id" TEXT NOT NULL,
    "aiResponseId" TEXT NOT NULL,
    "chunkId" TEXT,
    "sourceTitle" TEXT NOT NULL,
    "authorOrg" TEXT,
    "pageNumber" INTEGER,
    "sourceUrl" TEXT,
    "snippet" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "citations_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "citations_aiResponseId_idx" ON "citations"("aiResponseId");

-- ============================================================================
-- RECOMMENDATIONS
-- ============================================================================

CREATE TABLE "learning_recommendations" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topicName" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "actionLabel" TEXT NOT NULL,
    "actionType" TEXT NOT NULL DEFAULT 'PRACTICE',
    "priority" INTEGER NOT NULL DEFAULT 1,
    "isDismissed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "learning_recommendations_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "learning_recommendations_userId_idx" ON "learning_recommendations"("userId");

-- ============================================================================
-- RISK ENGINE
-- ============================================================================

CREATE TABLE "student_risk_scores" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "riskLevel" "RiskLevel" NOT NULL,
    "riskScore" DOUBLE PRECISION NOT NULL,
    "reasons" JSONB NOT NULL,
    "averageScore" DOUBLE PRECISION,
    "weakestTopic" TEXT,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "student_risk_scores_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "student_risk_scores_userId_idx" ON "student_risk_scores"("userId");
CREATE INDEX "student_risk_scores_riskLevel_idx" ON "student_risk_scores"("riskLevel");

CREATE TABLE "misconceptions" (
    "id" TEXT NOT NULL,
    "topicId" TEXT,
    "topicName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "incorrectPattern" TEXT NOT NULL,
    "affectedStudentCount" INTEGER NOT NULL DEFAULT 0,
    "interventionSuggestion" TEXT NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "misconceptions_pkey" PRIMARY KEY ("id")
);

-- ============================================================================
-- CLASSES
-- ============================================================================

CREATE TABLE "classes" (
    "id" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gradeLevel" "EducationalLevel" NOT NULL DEFAULT 'GRADE_8',
    "subjectName" TEXT,
    "joinCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "classes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "classes_joinCode_key" ON "classes"("joinCode");
CREATE INDEX "classes_teacherId_idx" ON "classes"("teacherId");

CREATE TABLE "class_students" (
    "id" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "class_students_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "class_students_classId_studentId_key" ON "class_students"("classId", "studentId");
CREATE INDEX "class_students_classId_idx" ON "class_students"("classId");
CREATE INDEX "class_students_studentId_idx" ON "class_students"("studentId");

-- ============================================================================
-- FOREIGN KEYS
-- ============================================================================

ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "teacher_profiles" ADD CONSTRAINT "teacher_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "topics" ADD CONSTRAINT "topics_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "topics" ADD CONSTRAINT "topics_prerequisiteTopicId_fkey" FOREIGN KEY ("prerequisiteTopicId") REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "educational_documents" ADD CONSTRAINT "educational_documents_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "educational_documents" ADD CONSTRAINT "educational_documents_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "document_chunks" ADD CONSTRAINT "document_chunks_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "educational_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "document_chunks" ADD CONSTRAINT "document_chunks_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "questions" ADD CONSTRAINT "questions_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "quiz_answers" ADD CONSTRAINT "quiz_answers_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "quiz_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_answers" ADD CONSTRAINT "quiz_answers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "student_topic_mastery" ADD CONSTRAINT "student_topic_mastery_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "student_topic_mastery" ADD CONSTRAINT "student_topic_mastery_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "doubts" ADD CONSTRAINT "doubts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "doubts" ADD CONSTRAINT "doubts_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ai_responses" ADD CONSTRAINT "ai_responses_doubtId_fkey" FOREIGN KEY ("doubtId") REFERENCES "doubts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "citations" ADD CONSTRAINT "citations_aiResponseId_fkey" FOREIGN KEY ("aiResponseId") REFERENCES "ai_responses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "citations" ADD CONSTRAINT "citations_chunkId_fkey" FOREIGN KEY ("chunkId") REFERENCES "document_chunks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "learning_recommendations" ADD CONSTRAINT "learning_recommendations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "student_risk_scores" ADD CONSTRAINT "student_risk_scores_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "classes" ADD CONSTRAINT "classes_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "teacher_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "class_students" ADD CONSTRAINT "class_students_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "class_students" ADD CONSTRAINT "class_students_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;