import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute } from "@/routes/ProtectedRoute";

import RootRedirect from "@/pages/RootRedirect";
import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";

import { StudentLayout } from "@/components/layout/StudentLayout";
import StudentDashboardPage from "@/pages/student/StudentDashboardPage";
import AiTutorPage from "@/pages/student/AiTutorPage";
import PracticePage from "@/pages/student/PracticePage";
import ProgressPage from "@/pages/student/ProgressPage";
import DoubtHistoryPage from "@/pages/student/DoubtHistoryPage";
import StudentSettingsPage from "@/pages/student/StudentSettingsPage";
import DiagnosticAssessmentPage from "@/pages/student/DiagnosticAssessmentPage";
import MistakeReviewPage from "@/pages/student/MistakeReviewPage";

import { TeacherLayout } from "@/components/layout/TeacherLayout";
import TeacherOverviewPage from "@/pages/teacher/TeacherOverviewPage";
import TeacherStudentsPage from "@/pages/teacher/TeacherStudentsPage";
import TeacherStudentDetailPage from "@/pages/teacher/TeacherStudentDetailPage";
import TeacherRiskPage from "@/pages/teacher/TeacherRiskPage";
import TeacherMisconceptionsPage from "@/pages/teacher/TeacherMisconceptionsPage";

import { AdminLayout } from "@/components/layout/AdminLayout";
import AdminOverviewPage from "@/pages/admin/AdminOverviewPage";
import AdminUsersPage from "@/pages/admin/AdminUsersPage";
import AdminDocumentsPage from "@/pages/admin/AdminDocumentsPage";
import AdminCurriculumPage from "@/pages/admin/AdminCurriculumPage";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute allowedRoles={["STUDENT"]} />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<StudentDashboardPage />} />
              <Route path="tutor" element={<AiTutorPage />} />
              <Route path="practice" element={<PracticePage />} />
              <Route path="progress" element={<ProgressPage />} />
              <Route path="history" element={<DoubtHistoryPage />} />
              <Route path="settings" element={<StudentSettingsPage />} />
              <Route path="assessment" element={<DiagnosticAssessmentPage />} />
              <Route path="mistakes" element={<MistakeReviewPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["TEACHER"]} />}>
            <Route path="/teacher" element={<TeacherLayout />}>
              <Route index element={<TeacherOverviewPage />} />
              <Route path="students" element={<TeacherStudentsPage />} />
              <Route path="students/:studentUserId" element={<TeacherStudentDetailPage />} />
              <Route path="risk" element={<TeacherRiskPage />} />
              <Route path="misconceptions" element={<TeacherMisconceptionsPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="documents" element={<AdminDocumentsPage />} />
              <Route path="curriculum" element={<AdminCurriculumPage />} />
            </Route>
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
