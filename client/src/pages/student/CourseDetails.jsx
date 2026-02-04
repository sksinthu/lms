import { toast } from 'react-hot-toast';
import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { generateCertificate } from '../../utils/certificateGenerator';
import { getCourseDetails, enrollInCourse } from '../../services/student.service';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PaymentModal from '../../components/common/PaymentModal';

const CourseDetails = () => {
  const [searchParams] = useSearchParams();
  const courseId = searchParams.get('id');
  const navigate = useNavigate();
  const { user } = useAuth();

  const [userSubmissions, setUserSubmissions] = useState([]);
  const [course, setCourse] = useState(null);
  const [syllabus, setSyllabus] = useState([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrollmentData, setEnrollmentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    if (courseId) loadCourse();
  }, [courseId]);

  const loadCourse = async () => {
    try {
      const data = await getCourseDetails(courseId);
      setCourse(data.course);
      setIsEnrolled(data.isEnrolled);
      setEnrollmentData(data.enrollmentData);
      setSyllabus(data.syllabus || []);
      setUserSubmissions(data.userSubmissions || []);
    } catch (error) {
      console.error('Failed to load course details', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollClick = () => {
    if (course.price > 0 && !isEnrolled) {
      navigate(`/student/payment/${courseId}`);
    } else {
      handleEnroll();
    }
  };

  const handleEnroll = async () => {
    setEnrolling(true);
    try {
      await enrollInCourse(courseId);
      setIsEnrolled(true);
      loadCourse();
      toast.success('Enrolled successfully! You can now start learning.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Enrollment failed');
    } finally {
      setEnrolling(false);
    }
  };

  const handleDownloadCertificate = () => {
    if (!user || !course) return;
    if (!enrollmentData || enrollmentData.progressPercent < 100) {
      toast.error("Please complete 100% of the course to download the certificate.");
      return;
    }

    try {
      const pdfBlob = generateCertificate(
        user.name || 'Student',
        course.title,
        course.trainerId?.name || 'Instructor'
      );

      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${course.title}_Certificate.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setTimeout(() => URL.revokeObjectURL(url), 100);
      toast.success('Certificate Downloaded!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate certificate');
    }
  };

  const isTaskCompleted = (taskId) =>
    userSubmissions.some(
      (s) => s.taskId === taskId && (s.status === 'submitted' || s.status === 'graded')
    );

  if (loading) return <div className="p-8 text-center">Loading details...</div>;
  if (!course) return <div className="p-8 text-center">Course not found</div>;

  return (
    <div className="space-y-6">
      {/* Course Header */}
      <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-1/3">
            <div className="aspect-video bg-primary-100 rounded-xl flex items-center justify-center text-6xl">
              🎓
            </div>
          </div>
          <div className="w-full md:w-2/3">
            <div className="flex items-center gap-2 mb-2">
              <span className="bg-primary-50 text-primary-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
                {course.level}
              </span>
              <span className="text-gray-500 text-sm">{course.category}</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{course.title}</h1>
            <p className="text-gray-600 leading-relaxed mb-6">
              {course.description || 'No description provided for this course.'}
            </p>

            <div className="flex items-center gap-4">
              {isEnrolled ? (
                <div className="flex flex-col gap-2 items-start">
                  <Button className="!w-auto !bg-green-600 hover:!bg-green-700 cursor-default">
                    Already Enrolled
                  </Button>

                  {/* Certificate Button Visible After Enrollment */}
                  {/* Certificate Button Visible After Enrollment */}
                  <Button
                    onClick={handleDownloadCertificate}
                    disabled={!enrollmentData || enrollmentData.progressPercent < 100}
                    className={`!w-auto border-none
                      ${(!enrollmentData || enrollmentData.progressPercent < 100)
                        ? '!bg-gray-300 text-gray-500 cursor-not-allowed'
                        : '!bg-yellow-500 hover:!bg-yellow-600 !text-black animate-pulse'}
                    `}
                  >
                    {(!enrollmentData || enrollmentData.progressPercent < 100)
                      ? `🔒 Complete 100% to Download (${enrollmentData?.progressPercent || 0}%)`
                      : '🏆 Download Certificate'}
                  </Button>
                </div>
              ) : (
                <Button onClick={handleEnrollClick} disabled={enrolling} className="!w-auto">
                  {enrolling ? 'Enrolling...' : course.price > 0 ? `Buy Now for ₹${course.price}` : 'Enroll Now'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Course Content */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-gray-800">Course Content</h2>
          <div className="space-y-6">
            {syllabus.length === 0 && <p className="text-gray-500">No content uploaded yet.</p>}

            {syllabus.map((module, idx) => (
              <Card key={module._id} className="overflow-hidden">
                <div className="bg-gray-50 p-4 border-b border-gray-200">
                  <h3 className="font-bold text-gray-800">Module {idx + 1}: {module.title}</h3>
                </div>
                <div className="divide-y divide-gray-100">
                  {/* Lessons */}
                  {module.lessons?.map((lesson, lIdx) => (
                    <div
                      key={lesson._id}
                      className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                        L{lIdx + 1}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-gray-800">{lesson.title}</div>
                        <div className="text-xs text-gray-500 capitalize">
                          {lesson.type} • {lesson.durationMinutes} min
                        </div>
                      </div>
                      {isEnrolled && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate(`/student/lessons/${lesson._id}`)}
                        >
                          View
                        </Button>
                      )}
                    </div>
                  ))}

                  {/* Assignments */}
                  {module.assignments?.map((assign, aIdx) => {
                    const completed = isTaskCompleted(assign._id);
                    return (
                      <div
                        key={assign._id}
                        className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors bg-purple-50/30"
                      >
                        <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs font-bold">
                          A{aIdx + 1}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-800">{assign.title}</div>
                          <div className="text-xs text-gray-500">Assignment • {assign.totalMarks} Marks</div>
                        </div>
                        {isEnrolled && (
                          <div className="flex items-center gap-2">
                            {completed && <span className="text-xs text-green-600 font-bold">Submitted</span>}
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => navigate(`/student/assignment/${assign._id}`)}
                            >
                              {completed ? 'View' : 'Start'}
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Quizzes */}
                  {module.quizzes?.map((quiz, qIdx) => {
                    const completed = isTaskCompleted(quiz._id);
                    return (
                      <div
                        key={quiz._id}
                        className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors bg-orange-50/30"
                      >
                        <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-xs font-bold">
                          Q{qIdx + 1}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-800">{quiz.title}</div>
                          <div className="text-xs text-gray-500">Quiz • {quiz.totalMarks} Marks</div>
                        </div>
                        {isEnrolled && (
                          <div className="flex items-center gap-2">
                            {completed && <span className="text-xs text-green-600 font-bold">Done</span>}
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                if (completed) {
                                  navigate(`/student/quiz/${quiz._id}`);
                                } else {
                                  // Open in new window for lockdown
                                  window.open(`/student/quiz/${quiz._id}`, '_blank', 'noopener,noreferrer');
                                }
                              }}
                            >
                              {completed ? 'Result' : 'Take'}
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {(!module.lessons?.length && !module.assignments?.length && !module.quizzes?.length) && (
                    <div className="p-4 text-center text-gray-400 text-sm">Empty module</div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Trainer Card */}
        <div className="space-y-6">
          <Card title="Trainer">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center font-bold text-gray-500">
                {course.trainerId?.name?.[0] || 'T'}
              </div>
              <div>
                <div className="font-bold text-gray-900">{course.trainerId?.name || 'Unknown Trainer'}</div>
                <div className="text-sm text-gray-500">Instructor</div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CourseDetails;
