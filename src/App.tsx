import { Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout.tsx'
import AddMedicationPage from './pages/AddMedicationPage.tsx'
import Layout from './components/Layout.tsx'
import FamilyCalendarPage from './pages/FamilyCalendarPage.tsx'
import FamilyManagementPage from './pages/FamilyManagementPage.tsx'
import FamilyOverviewPage from './pages/FamilyOverviewPage.tsx'
import JoinPage from './pages/JoinPage.tsx'
import MedicationInventoryPage from './pages/MedicationInventoryPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import RequestSentPage from './pages/RequestSentPage.tsx'
import WelcomePage from './pages/WelcomePage.tsx'

export default function App() {
  return (
    <Routes>
      {/* Full-screen sign-up flow with its own branding, so it skips the site header/footer */}
      <Route path="join" element={<JoinPage />} />
      <Route path="request-sent" element={<RequestSentPage />} />

      {/* Logged-in app: sidebar + utility bar from AppLayout */}
      <Route element={<AppLayout />}>
        <Route path="family" element={<FamilyOverviewPage />} />
        <Route path="calendar" element={<FamilyCalendarPage />} />
        <Route path="manage" element={<FamilyManagementPage />} />
        <Route path="medications" element={<MedicationInventoryPage />} />
        <Route path="medications/new" element={<AddMedicationPage />} />
      </Route>

      <Route element={<Layout />}>
        <Route index element={<WelcomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
