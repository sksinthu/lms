import { NavLink } from 'react-router-dom';

const linkClass = ({ isActive }) =>
  [
    'block px-3 py-2 rounded-lg font-semibold text-sm',
    isActive
      ? 'bg-primary-600 text-white'
      : 'text-gray-900 hover:bg-gray-100',
  ].join(' ');

export default function TrainerSidebar({ showClose = false, onClose, onNavigate }) {
  return (
    <aside className="w-72 lg:w-64 p-4 border-r border-gray-100 h-full lg:h-screen lg:sticky lg:top-0 bg-white">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-xl font-bold text-primary-600 m-0">LMS</h2>
          <p className="mt-1 text-sm text-gray-500">Trainer Panel</p>
        </div>

        {showClose && (
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden px-3 py-2 rounded-lg border border-gray-200 text-sm font-semibold"
          >
            Close
          </button>
        )}
      </div>

      <nav className="space-y-1">
        <NavLink to="/trainer/dashboard" className={linkClass} onClick={onNavigate}>
          Dashboard
        </NavLink>
        <NavLink to="/trainer/courses" className={linkClass} onClick={onNavigate}>
          Course Module
        </NavLink>
        <NavLink to="/trainer/enrollments" className={linkClass} onClick={onNavigate}>
          Enroll Details
        </NavLink>
        <NavLink to="/trainer/content" className={linkClass} onClick={onNavigate}>
          Course Content
        </NavLink>
        <NavLink to="/trainer/tasks" className={linkClass} onClick={onNavigate}>
          Task Module
        </NavLink>
        <NavLink to="/trainer/submissions" className={linkClass} onClick={onNavigate}>
          Submissions
        </NavLink>
        <NavLink to="/trainer/grades" className={linkClass} onClick={onNavigate}>
          Student Grades
        </NavLink>
        <NavLink to="/trainer/feedback" className={linkClass} onClick={onNavigate}>
          Feedback Review
        </NavLink>
        <NavLink to="/trainer/students" className={linkClass} onClick={onNavigate}>
          Student Page
        </NavLink>
      </nav>
    </aside>
  );
}
