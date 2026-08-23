export type Role = "STUDENT" | "TEACHER" | "ADMIN";
export type Language = "ENGLISH" | "HINDI" | "GUJARATI";
export type DifficultyLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type EducationalLevel = "GRADE_6" | "GRADE_7" | "GRADE_8" | "GRADE_9" | "GRADE_10" | "GRADE_11" | "GRADE_12";
export type QuestionType = "MULTIPLE_CHOICE" | "SHORT_ANSWER" | "TRUE_FALSE";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type DoubtStatus = "OPEN" | "ANSWERED" | "NEEDS_REVIEW";
export type DocumentStatus = "PENDING" | "PROCESSING" | "READY" | "FAILED";
export type AttemptSource = "DIAGNOSTIC" | "PRACTICE" | "QUIZ";

export interface StudentProfile {
  id: string;
  userId: string;
  preferredLanguage: Language;
  educationalLevel: EducationalLevel;
  preferredDifficulty: DifficultyLevel;
  schoolName?: string | null;
  avatarColor: string;
}

export interface TeacherProfile {
  id: string;
  userId: string;
  schoolName?: string | null;
  subjectSpecialty?: string | null;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  studentProfile?: StudentProfile | null;
  teacherProfile?: TeacherProfile | null;
}

export interface Subject {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  iconName: string;
  colorHex: string;
  topics?: Topic[];
}

export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  slug: string;
  description?: string | null;
  orderIndex: number;
  difficultyBase: DifficultyLevel;
  prerequisiteTopicId?: string | null;
  subject?: Subject;
}

export interface QuestionPublic {
  id: string;
  topicId: string;
  topicName?: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  text: string;
  options?: string[] | null;
}

export interface Citation {
  id: string;
  sourceTitle: string;
  authorOrg?: string | null;
  pageNumber?: number | null;
  sourceUrl?: string | null;
  snippet?: string | null;
}

export interface AiResponse {
  id: string;
  explanationText: string;
  hadSufficientContext: boolean;
  modelUsed?: string | null;
  language: Language;
  difficulty: DifficultyLevel;
  citations: Citation[];
  createdAt: string;
}

export interface Doubt {
  id: string;
  questionText: string;
  language: Language;
  requestedDifficulty: DifficultyLevel;
  status: DoubtStatus;
  createdAt: string;
  topic?: Topic | null;
  aiResponse?: AiResponse | null;
}

export interface StudentTopicMastery {
  id: string;
  userId: string;
  topicId: string;
  masteryPercent: number;
  attemptsCount: number;
  correctCount: number;
  consecutiveWrong: number;
  lastAttemptAt?: string | null;
  topic: Topic;
}

export interface LearningRecommendation {
  id: string;
  topicName: string;
  reason: string;
  actionLabel: string;
  actionType: string;
  priority: number;
}

export interface QuizAttempt {
  id: string;
  source: AttemptSource;
  topicId?: string | null;
  topic?: Topic | null;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  startedAt: string;
  completedAt?: string | null;
}

export interface StudentDashboard {
  profile: StudentProfile;
  fullName: string;
  overallMasteryPercent: number;
  topicMastery: StudentTopicMastery[];
  recentDoubts: Doubt[];
  recommendations: LearningRecommendation[];
  recentAttempts: QuizAttempt[];
  stats: {
    totalPracticeAttempts: number;
    totalDoubtsAsked: number;
    topicsTracked: number;
  };
}

export interface ClassStudentSummary {
  studentId: string;
  userId: string;
  fullName: string;
  email: string;
  avatarColor: string;
  overallMastery: number;
  averageScore: number | null;
  riskLevel: RiskLevel;
  riskScore: number;
}

export interface ClassRecord {
  id: string;
  name: string;
  gradeLevel: EducationalLevel;
  subjectName?: string | null;
  joinCode: string;
  students?: { student: { user: User } }[];
}

export interface StudentRiskScore {
  id: string;
  riskLevel: RiskLevel;
  riskScore: number;
  reasons: string[];
  averageScore?: number | null;
  weakestTopic?: string | null;
  computedAt: string;
}

export interface Misconception {
  id: string;
  topicName: string;
  description: string;
  incorrectPattern: string;
  affectedStudentCount: number;
  interventionSuggestion: string;
}

export interface EducationalDocument {
  id: string;
  title: string;
  authorOrg?: string | null;
  sourceUrl?: string | null;
  license?: string | null;
  status: DocumentStatus;
  pageCount?: number | null;
  chunkCount: number;
  ingestErrorMessage?: string | null;
  subject?: Subject | null;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}
