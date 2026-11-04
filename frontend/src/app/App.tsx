import { Navigate, Route, Routes } from "react-router-dom";
import { AccountProfilePage, AdminSettingsPage } from "./AccountProfilePage";
import { AppShell } from "./AppShell";
import { ScrollToTop } from "./ScrollToTop";
import { RouteErrorPage } from "./RouteErrorPage";
import { AuthPage } from "../features/auth/pages/AuthPage";
import { RegisterPage } from "../features/auth/pages/RegisterPage";
import { VerifyEmailPage } from "../features/auth/pages/VerifyEmailPage";
import { AccountRecoveryPage } from "../features/auth/pages/AccountRecoveryPage";
import { OsasPage } from "../features/admin/pages/OsasPage";
import { AdminPage } from "../features/admin/pages/AdminPage";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { NotificationsPage } from "../features/notifications/pages/NotificationsPage";
import { InquiryThreadPage } from "../features/questions/pages/InquiryThreadPage";
import { StudentQuestionsPage } from "../features/questions/pages/StudentQuestionsPage";
import { OsasOverviewPage } from "../features/admin/pages/OsasOverviewPage";
import { OfficerAnnouncementsPage } from "../features/admin/pages/OfficerAnnouncementsPage";
import { OfficerQuestionsPage } from "../features/admin/pages/OfficerQuestionsPage";
import { AdminOverviewPage } from "../features/admin/pages/AdminOverviewPage";
import { AdminAuditPage } from "../features/admin/pages/AdminAuditPage";
import { LandingPage } from "../features/marketing/pages/LandingPage";
import { DirectoryPage } from "../features/scholarships/pages/DirectoryPage";
import { ProfilePage } from "../features/profile/pages/ProfilePage";
import { EligibilityPage } from "../features/eligibility/pages/EligibilityPage";
import { AnnouncementsPage } from "../features/announcements/pages/AnnouncementsPage";

export function App() {
  return (
    <><ScrollToTop/><AppShell>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/scholarships" element={<DirectoryPage />} />
          <Route path="/app" element={<DashboardPage />} />
          <Route path="/app/notifications" element={<NotificationsPage />} />
          <Route path="/app/questions/:id" element={<InquiryThreadPage />} />
          <Route path="/app/questions" element={<StudentQuestionsPage />} />
          <Route path="/app/settings" element={<ProfilePage />} />
          <Route path="/app/saved" element={<Navigate to="/app/tracked" replace />} />
          <Route path="/app/tracked" element={<DirectoryPage view="tracked" />} />
          <Route path="/app/profile" element={<ProfilePage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/osas/profile" element={<AccountProfilePage />} />
          <Route path="/admin/profile" element={<AccountProfilePage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
          <Route path="/osas" element={<OsasOverviewPage />} />
          <Route path="/osas/scholarships" element={<OsasPage />} />
          <Route path="/osas/announcements" element={<OfficerAnnouncementsPage />} />
          <Route path="/osas/questions/:id" element={<InquiryThreadPage officer />} />
          <Route path="/osas/questions" element={<OfficerQuestionsPage />} />
          <Route path="/admin" element={<AdminOverviewPage />} />
          <Route path="/admin/users" element={<AdminPage />} />
          <Route path="/admin/audit" element={<AdminAuditPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<AccountRecoveryPage mode="forgot" />} />
          <Route path="/reset-password" element={<AccountRecoveryPage mode="reset" />} />
          <Route path="/announcements" element={<AnnouncementsPage />} />
          <Route path="/eligibility" element={<EligibilityPage />} />
          <Route path="/guides" element={<Navigate to="/scholarships" replace />} />
          <Route path="*" element={<RouteErrorPage />} />
        </Routes>
    </AppShell></>
  );
}
