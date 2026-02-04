import api from "../api/axios";

export const getAllCourses = async (search = "") => {
  const res = await api.get("/student/courses", { params: { search } });
  return res.data;
};

export const getCourseDetails = async (id) => {
  const res = await api.get(`/student/courses/${id}`);
  return res.data;
};

export const getEnrolledCourses = async () => {
  const res = await api.get("/student/enrolled");
  return res.data;
};

export const enrollInCourse = async (courseId, paymentResult = null) => {
  const res = await api.post("/student/enroll", { courseId, paymentResult });
  return res.data;
};

export const getLessonContent = async (id) => {
  const res = await api.get(`/student/lessons/${id}`);
  return res.data;
};

export const markLessonComplete = async (id) => {
  const res = await api.post(`/student/lessons/${id}/complete`);
  return res.data;
};

export const getTasks = async () => {
  const res = await api.get("/student/tasks");
  return res.data;
};

export const getAssignment = async (id) => {
  const res = await api.get(`/student/assignments/${id}`);
  return res.data;
};

export const submitAssignment = async (id, payload) => {
  const res = await api.post(`/student/assignments/${id}/submit`, payload);
  return res.data;
};

export const getQuiz = async (id) => {
  const res = await api.get(`/student/quizzes/${id}`);
  return res.data;
};

export const submitQuiz = async (id, payload) => {
  const res = await api.post(`/student/quizzes/${id}/submit`, payload);
  return res.data;
};

export const getGrades = async () => {
  const res = await api.get("/student/grades");
  return res.data;
};

export const submitFeedback = async (payload) => {
  const res = await api.post("/student/feedback", payload);
  return res.data;
};

export const updateProfile = async (payload) => {
  const res = await api.put("/student/profile", payload);
  return res.data;
};

// Q&A
export const askQuestion = async (payload) => {
  const res = await api.post("/student/questions", payload);
  return res.data;
};

export const getMyQuestions = async () => {
  const res = await api.get("/student/questions");
  return res.data;
};

// Proctoring
export const uploadSnapshot = async (file) => {
  const formData = new FormData();
  formData.append("image", file);
  const res = await api.post("/upload/snapshot", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return res.data;
};
