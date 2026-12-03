import { Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout.tsx'
import AddMedicationPage from './pages/AddMedicationPage.tsx'
import DoctorVisitSummaryPage from './pages/DoctorVisitSummaryPage.tsx'
import EditMedicationPage from './pages/EditMedicationPage.tsx'
import Layout from './components/Layout.tsx'
import FamilyCalendarPage from './pages/FamilyCalendarPage.tsx'
import FamilyManagementPage from './pages/FamilyManagementPage.tsx'
import FamilyOverviewPage from './pages/FamilyOverviewPage.tsx'
import JoinPage from './pages/JoinPage.tsx'
import MedicationInventoryPage from './pages/MedicationInventoryPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import RequestSentPage from './pages/RequestSentPage.tsx'
import RequireAuth from './components/RequireAuth.tsx'
import RequireMember from './components/RequireMember.tsx'
import SignInPage from './pages/SignInPage.tsx'
import TodayPage from './pages/TodayPage.tsx'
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
          {/* Large view for older adults: no sidebar, just a link back */}
          <Route path="today" element={<TodayPage />} />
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

      <Route element={<Layout />}>
        <Route index element={<WelcomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
