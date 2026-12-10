import { Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout.tsx'
import AddMedicationPage from './pages/AddMedicationPage.tsx'
import DoctorVisitSummaryPage from './pages/DoctorVisitSummaryPage.tsx'
import EditMedicationPage from './pages/EditMedicationPage.tsx'
import Layout from './components/Layout.tsx'
import FamilyCalendarPage from './pages/FamilyCalendarPage.tsx'
import FamilyManagementPage from './pages/FamilyManagementPage.tsx'
import FamilyOverviewPage from './pages/FamilyOverviewPage.tsx'
import HelpPage from './pages/HelpPage.tsx'
import InfoPagesLayout from './components/InfoPagesLayout.tsx'
import JoinPage from './pages/JoinPage.tsx'
import MedicationInventoryPage from './pages/MedicationInventoryPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import PrivacyPage from './pages/PrivacyPage.tsx'
import RequestSentPage from './pages/RequestSentPage.tsx'
import RequireAuth from './components/RequireAuth.tsx'
import RequireMember from './components/RequireMember.tsx'
import SignInPage from './pages/SignInPage.tsx'
import TermsPage from './pages/TermsPage.tsx'
import TodayShortcut from './components/TodayShortcut.tsx'
import WelcomePage from './pages/WelcomePage.tsx'

export default function App() {
  return (
    <Routes>
      {/* Full-screen sign-up and sign-in with their own branding, so they skip the site header/footer */}
      <Route path="join" element={<JoinPage />} />
      <Route path="sign-in" element={<SignInPage />} />

      {/* Logged-in app: sidebar + utility bar from AppLayout */}
      <Route element={<RequireAuth />}>
        <Route path="request-sent" element={<RequestSentPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<RequireMember />}>
          {/* Shortcut: Family overview with the large view on */}
          <Route path="today" element={<TodayShortcut />} />
          {/* Printable page: no sidebar to hide */}
          <Route path="medications/summary/:memberId" element={<DoctorVisitSummaryPage />} />
          <Route element={<AppLayout />}>
            <Route path="family" element={<FamilyOverviewPage />} />
            <Route path="calendar" element={<FamilyCalendarPage />} />
            <Route path="manage" element={<FamilyManagementPage />} />
            <Route path="medications" element={<MedicationInventoryPage />} />
            <Route path="medications/new" element={<AddMedicationPage />} />
            <Route path="medications/:id/edit" element={<EditMedicationPage />} />
          </Route>
        </Route>
      </Route>

      {/* In the app for signed-in members, on the public site for everyone else */}
      <Route element={<InfoPagesLayout />}>
        <Route path="help" element={<HelpPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="terms" element={<TermsPage />} />
      </Route>

      <Route element={<Layout />}>
        <Route index element={<WelcomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
