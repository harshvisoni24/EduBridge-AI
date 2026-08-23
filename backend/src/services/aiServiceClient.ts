import axios, { AxiosInstance } from "axios";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
import { logger } from "../config/logger";

/**
 * Thin client for the internal Python/FastAPI AI service. The Node backend
 * is the only service allowed to call this — the React frontend never talks
 * to the AI service or to Gemini directly.
 */
class AiServiceClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.aiServiceUrl,
      timeout: env.aiServiceTimeoutMs,
      headers: { "Content-Type": "application/json" },
    });
  }

  private async post<T>(path: string, payload: unknown): Promise<T> {
    try {
      const { data } = await this.client.post<T>(path, payload);
      return data;
    } catch (err: any) {
      if (err.code === "ECONNABORTED") {
        logger.error(`AI service timeout calling ${path}`);
        throw new AppError("The AI service took too long to respond. Please try again.", 504);
      }
      if (err.response) {
        logger.error(`AI service error ${err.response.status} calling ${path}`, err.response.data);
        throw new AppError(
          err.response.data?.detail || "The AI service returned an error.",
          err.response.status >= 400 && err.response.status < 600 ? err.response.status : 502
        );
      }
      logger.error(`AI service unreachable at ${env.aiServiceUrl}${path}`, err.message);
      throw new AppError(
        "The AI service is currently unreachable. Make sure the Python AI service is running (see README).",
        503
      );
    }
  }

  askDoubt(payload: {
    question_text: string;
    topic_id?: string | null;
    topic_name?: string | null;
    language: string;
    difficulty: string;
    student_level: string;
    student_mastery?: Record<string, number>;
    recent_mistakes?: string[];
  }) {
    return this.post<{
      explanation_text: string;
      had_sufficient_context: boolean;
      model_used: string;
      citations: {
        chunk_id: string | null;
        source_title: string;
        author_org: string | null;
        page_number: number | null;
        source_url: string | null;
        snippet: string | null;
      }[];
    }>("/ai/ask", payload);
  }

  generatePractice(payload: {
    topic_name: string;
    difficulty: string;
    count: number;
    language: string;
    concept_focus?: string | null;
  }) {
    return this.post<{
      questions: {
        text: string;
        type: string;
        options: string[] | null;
        correct_answer: string;
        explanation: string;
        concept_tested: string;
        difficulty: string;
      }[];
    }>("/ai/generate-practice", payload);
  }

  analyzeAnswer(payload: {
    question_text: string;
    correct_answer: string;
    student_answer: string;
    explanation: string;
  }) {
    return this.post<{ is_correct: boolean; misconception_hint: string | null }>(
      "/ai/analyze-answer",
      payload
    );
  }

  embedText(payload: { texts: string[] }) {
    return this.post<{ embeddings: number[][] }>("/ai/embed", payload);
  }

  ingestDocument(payload: {
    document_id: string;
    file_path: string;
    subject_name?: string | null;
    default_topic_id?: string | null;
  }) {
    return this.post<{ chunk_count: number; page_count: number }>("/ai/ingest-document", payload);
  }
}

export const aiServiceClient = new AiServiceClient();
