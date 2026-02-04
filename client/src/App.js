import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';

//layout for trainer
import TrainerLayout from "./components/layout/TrainerLayout";
import StudentLayout from "./components/layout/StudentLayout";

// Student Pages
import StudentHome from './pages/student/StudentHome';
import CourseLibrary from './pages/student/CourseLibrary';
import CourseDetails from './pages/student/CourseDetails';
import LessonViewer from './pages/student/LessonViewer';
import StudentTasks from "./pages/student/StudentTasks";
import AssignmentSubmit from "./pages/student/AssignmentSubmit";
import QuizTaker from "./pages/student/QuizTaker";
import StudentGrades from "./pages/student/StudentGrades";
import StudentFeedback from './pages/student/StudentFeedback';
import AskQuestion from './pages/student/AskQuestion';
import ProfileSettings from './pages/student/ProfileSettings';
import PaymentPage from './pages/student/PaymentPage';

// Trainer Pages
import TrainerDashboard from './pages/trainer/TrainerDashboard';
import CourseModule from './pages/trainer/CourseModule';
import CourseContent from './pages/trainer/CourseContent';
import TaskModule from './pages/trainer/TaskModule';
import EnrollDetails from './pages/trainer/EnrollDetails';
import FeedbackReview from './pages/trainer/FeedbackReview';
import StudentDetails from './pages/trainer/StudentDetails';
import TrainerProfile from './pages/trainer/TrainerProfile';
import SubmissionModule from './pages/trainer/SubmissionModule';

// Admin Pages
import AdminLayout from './components/layout/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsers from './pages/admin/ManageUsers';
import ManageCourses from './pages/admin/ManageCourses';
import Reports from './pages/admin/Reports';
import RecentActivity from './pages/admin/RecentActivity';
import Settings from './pages/admin/Settings';
import AdminProfile from './pages/admin/AdminProfile';
import Unauthorized from './pages/Unauthorized';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Protected Student Routes */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<Navigate to="home" replace />} />
              {/* Dashboard */}
              <Route path="home" element={<StudentHome />} />
              <Route path="dashboard" element={<Navigate to="/student/home" replace />} />

              {/* Courses */}
              <Route path="courses" element={<CourseLibrary />} />
              <Route path="course-details" element={<CourseDetails />} />
              <Route path="payment/:courseId" element={<PaymentPage />} />
              <Route path="lessons" element={<LessonViewer />} />
              <Route path="lessons/:id" element={<LessonViewer />} />

              {/* Assessments */}
              <Route path="tasks" element={<StudentTasks />} />
              <Route path="assignment/:id" element={<AssignmentSubmit />} />
              <Route path="quiz/:id" element={<QuizTaker />} />
              <Route path="grades" element={<StudentGrades />} />

              {/* User */}
              <Route path="feedback" element={<StudentFeedback />} />
              <Route path="questions" element={<AskQuestion />} />
              <Route path="profile" element={<ProfileSettings />} />
            </Route>
          </Route>

          {/* Protected Trainer Routes */}
          <Route element={<ProtectedRoute allowedRoles={["trainer"]} />}>
            <Route path="/trainer" element={<TrainerLayout />}>
              <Route path="dashboard" element={<TrainerDashboard />} />
              <Route path="courses" element={<CourseModule />} />
              <Route path="content" element={<CourseContent />} />
              <Route path="tasks" element={<TaskModule />} />
              <Route path="submissions" element={<SubmissionModule />} />
              <Route path="enrollments" element={<EnrollDetails />} />
              <Route path="grades" element={<StudentGrades />} />
              <Route path="feedback" element={<FeedbackReview />} />
              <Route path="students" element={<StudentDetails />} />
              <Route path="profile" element={<TrainerProfile />} />
            </Route>
          </Route>

          {/* Protected Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<ManageUsers />} />
              <Route path="courses" element={<ManageCourses />} />
              <Route path="feedback" element={<Reports />} />
              <Route path="activity" element={<RecentActivity />} />
              <Route path="settings" element={<Settings />} />
              <Route path="profile" element={<AdminProfile />} />

              {/* backward-compat */}
              <Route path="reports" element={<Navigate to="/admin/feedback" replace />} />
            </Route>
          </Route>

          {/* Default Redirect */}
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
