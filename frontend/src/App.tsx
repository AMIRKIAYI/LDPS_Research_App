import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import SchoolsList from './pages/schools/SchoolsList';
import AttendanceGrid from './pages/instruments/AttendanceGrid';
import AttendanceVerify from './pages/instruments/AttendanceVerify';
import AssessmentLog from './pages/instruments/AssessmentLog';
import AssessmentVerify from './pages/instruments/AssessmentVerify';
import FidelityChecklist from './pages/instruments/FidelityChecklist';
import QuestionnaireForm from './pages/instruments/QuestionnaireForm';
import InterviewGuide from './pages/instruments/InterviewGuide';
import RoutinePracticeForm from './pages/instruments/RoutinePracticeForm';
import Reports from './pages/reports/Reports';
import LearnersAdmin from './pages/admin/LearnersAdmin';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/dashboard" element={
              <ProtectedRoute permission="VIEW_DASHBOARD"><Dashboard /></ProtectedRoute>
            } />
            <Route path="/schools" element={
              <ProtectedRoute permission="VIEW_SCHOOLS"><SchoolsList /></ProtectedRoute>
            } />
            <Route path="/instruments/attendance" element={
              <ProtectedRoute permission="FILL_ATTENDANCE"><AttendanceGrid /></ProtectedRoute>
            } />
            <Route path="/instruments/attendance/verify" element={
              <ProtectedRoute permission="VERIFY_ATTENDANCE"><AttendanceVerify /></ProtectedRoute>
            } />
            <Route path="/instruments/assessment" element={
              <ProtectedRoute permission="FILL_ASSESSMENT"><AssessmentLog /></ProtectedRoute>
            } />
            <Route path="/instruments/assessment/verify" element={
              <ProtectedRoute permission="VERIFY_ASSESSMENT"><AssessmentVerify /></ProtectedRoute>
            } />
            <Route path="/instruments/fidelity" element={
              <ProtectedRoute permission="FILL_FIDELITY" condition="LDPS">
                <FidelityChecklist />
              </ProtectedRoute>
            } />
            <Route path="/instruments/questionnaire" element={
              <ProtectedRoute permission="FILL_QUESTIONNAIRE"><QuestionnaireForm /></ProtectedRoute>
            } />
            <Route path="/instruments/interview" element={
              <ProtectedRoute permission="FILL_INTERVIEW"><InterviewGuide /></ProtectedRoute>
            } />
            <Route path="/instruments/routine" element={
              <ProtectedRoute permission="FILL_ROUTINE_PRACTICE" condition="ROUTINE">
                <RoutinePracticeForm />
              </ProtectedRoute>
            } />
            <Route path="/reports" element={
              <ProtectedRoute permission="VIEW_REPORTS"><Reports /></ProtectedRoute>
            } />
            <Route path="/admin/learners" element={
  <ProtectedRoute permission="MANAGE_LEARNERS"><LearnersAdmin /></ProtectedRoute>
} />

        
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}