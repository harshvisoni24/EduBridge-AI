import { useFetch } from "./useFetch";
import { Subject } from "@/types";

export function useSubjects() {
  return useFetch<Subject[]>("/curriculum/subjects");
}
