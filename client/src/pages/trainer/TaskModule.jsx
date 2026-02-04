import { useEffect, useMemo, useState } from "react";
import { getCourses } from "../../services/course.service";
import { getModules, getLessons } from "../../services/content.service";
import {
  getAssignments,
  createAssignment,
  toggleAssignmentPublish,
  deleteAssignment,
  getQuizzes,
  createQuiz,
  toggleQuizPublish,
  deleteQuiz,
} from "../../services/task.service";
import { generateQuiz } from "../../services/ai.service";

export default function TaskModule() {
  // selection
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");

  const [modules, setModules] = useState([]);
  const [moduleId, setModuleId] = useState("");

  const [lessons, setLessons] = useState([]);
  const [lessonId, setLessonId] = useState("");

  // tasks
  const [assignments, setAssignments] = useState([]);
  const [quizzes, setQuizzes] = useState([]);

  // loading/error
  const [error, setError] = useState("");
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // create assignment form
  const [aTitle, setATitle] = useState("");
  const [aInstructions, setAInstructions] = useState("");
  const [aMarks, setAMarks] = useState(100);

  // create quiz form (simple: 1 question)
  const [qTitle, setQTitle] = useState("");
  const [qTime, setQTime] = useState(10);
  const [qMarks, setQMarks] = useState(20);

  const [qq, setQQ] = useState("React is a ____ library?");
  const [opt1, setOpt1] = useState("Backend");
  const [opt2, setOpt2] = useState("Frontend");
  const [opt3, setOpt3] = useState("Database");
  const [opt4, setOpt4] = useState("OS");
  const [correctIndex, setCorrectIndex] = useState(1);
  const [qType, setQType] = useState("mcq"); // mcq | short_answer
  const [shortAnswer, setShortAnswer] = useState("");
  const [questionsList, setQuestionsList] = useState([]);

  // AI Quiz Generator
  const [aiTopic, setAiTopic] = useState("");
  const [aiNumQuestions, setAiNumQuestions] = useState(5);
  const [aiGenerating, setAiGenerating] = useState(false);

  // Load courses
  useEffect(() => {
    async function load() {
      try {
        setError("");
        setLoadingCourses(true);
        const data = await getCourses();
        setCourses(data);
        if (data.length > 0) setCourseId(data[0]._id);
      } catch (e) {
        setError(e?.response?.data?.message || e.message || "Failed to load courses");
      } finally {
        setLoadingCourses(false);
      }
    }
    load();
  }, []);

  // Load modules when course changes
  useEffect(() => {
    if (!courseId) {
      setModules([]);
      setModuleId("");
      setLessons([]);
      setLessonId("");
      setAssignments([]);
      setQuizzes([]);
      return;
    }

    async function loadModulesForCourse() {
      try {
        setError("");
        setLoadingModules(true);
        const data = await getModules(courseId);
        setModules(data);
        if (data.length > 0) setModuleId(data[0]._id);
        else {
          setModuleId("");
          setLessons([]);
          setLessonId("");
          setAssignments([]);
          setQuizzes([]);
        }
      } catch (e) {
        setError(e?.response?.data?.message || e.message || "Failed to load modules");
      } finally {
        setLoadingModules(false);
      }
    }

    loadModulesForCourse();
  }, [courseId]);

  // Load lessons when module changes
  useEffect(() => {
    if (!moduleId) {
      setLessons([]);
      setLessonId("");
      setAssignments([]);
      setQuizzes([]);
      return;
    }

    async function loadLessonsForModule() {
      try {
        setError("");
        setLoadingLessons(true);
        const data = await getLessons(moduleId);
        setLessons(data);
        if (data.length > 0) setLessonId(data[0]._id);
        else {
          setLessonId("");
          setAssignments([]);
          setQuizzes([]);
        }
      } catch (e) {
        setError(e?.response?.data?.message || e.message || "Failed to load lessons");
      } finally {
        setLoadingLessons(false);
      }
    }

    loadLessonsForModule();
  }, [moduleId]);

  // Load tasks when lesson changes
  useEffect(() => {
    if (!lessonId) {
      setAssignments([]);
      setQuizzes([]);
      return;
    }

    async function loadTasks() {
      try {
        setError("");
        setLoadingTasks(true);
        const [a, q] = await Promise.all([getAssignments(lessonId), getQuizzes(lessonId)]);
        setAssignments(a);
        setQuizzes(q);
      } catch (e) {
        setError(e?.response?.data?.message || e.message || "Failed to load tasks");
      } finally {
        setLoadingTasks(false);
      }
    }

    loadTasks();
  }, [lessonId]);

  const selectedCourse = useMemo(() => courses.find((c) => c._id === courseId), [courses, courseId]);
  const selectedModule = useMemo(() => modules.find((m) => m._id === moduleId), [modules, moduleId]);
  const selectedLesson = useMemo(() => lessons.find((l) => l._id === lessonId), [lessons, lessonId]);

  // actions
  async function onCreateAssignment(e) {
    e.preventDefault();
    if (!lessonId) return alert("Select a lesson first");
    if (!aTitle.trim()) return alert("Assignment title is required");

    try {
      setError("");
      const created = await createAssignment(lessonId, {
        title: aTitle,
        instructions: aInstructions,
        totalMarks: Number(aMarks || 0),
      });
      setAssignments((prev) => [created, ...prev]);
      setATitle("");
      setAInstructions("");
      setAMarks(100);
    } catch (e2) {
      setError(e2?.response?.data?.message || e2.message || "Create assignment failed");
    }
  }

  async function onToggleAssignment(id) {
    try {
      setError("");
      const updated = await toggleAssignmentPublish(id);
      setAssignments((prev) => prev.map((a) => (a._id === id ? updated : a)));
    } catch (e) {
      setError(e?.response?.data?.message || e.message || "Publish toggle failed");
    }
  }

  async function onDeleteAssignment(id) {
    const ok = window.confirm("Delete this assignment?");
    if (!ok) return;

    try {
      setError("");
      await deleteAssignment(id);
      setAssignments((prev) => prev.filter((a) => a._id !== id));
    } catch (e) {
      setError(e?.response?.data?.message || e.message || "Delete failed");
    }
  }

  // AI Quiz Generator
  async function handleGenerateQuiz() {
    if (!aiTopic.trim()) {
      return alert("Please enter a topic for quiz generation");
    }

    try {
      setAiGenerating(true);
      const result = await generateQuiz(aiTopic, aiNumQuestions);

      // Add generated questions to the list
      if (result.questions && result.questions.length > 0) {
        setQuestionsList(prev => [...prev, ...result.questions]);
        alert(`Generated ${result.questions.length} questions! Review and edit them below.`);
        setAiTopic(""); // Clear topic
      } else {
        alert("No questions were generated. Try a different topic.");
      }
    } catch (e) {
      alert("Failed to generate quiz: " + (e.response?.data?.message || e.message));
    } finally {
      setAiGenerating(false);
    }
  }

  // actions
  function handleAddQuestion() {
    console.log("handleAddQuestion called");
    if (!qq.trim()) return alert("Question text is required");

    let questionPayload = {
      question: qq,
      type: qType,
    };

    if (qType === "mcq") {
      const options = [opt1, opt2, opt3, opt4].map((x) => x.trim()).filter(Boolean);
      if (options.length < 2) return alert("Quiz needs at least 2 options");
      if (correctIndex < 0 || correctIndex >= options.length) return alert("Correct option index invalid (check options count)");
      questionPayload.options = options;
      questionPayload.correctIndex = Number(correctIndex);
    } else {
      if (!shortAnswer.trim()) return alert("Correct answer is required for short answer questions");
      questionPayload.correctAnswer = shortAnswer.trim();
    }

    console.log("Adding question:", questionPayload);
    setQuestionsList([...questionsList, questionPayload]);

    // Reset form completely
    setQQ("");
    setOpt1("");
    setOpt2("");
    setOpt3("");
    setOpt4("");
    setCorrectIndex(1); // Reset to default
    setShortAnswer("");
    // We keep qType as user might want to add multiple of same type
  }

  function handleDeleteQuestion(index) {
    setQuestionsList(questionsList.filter((_, i) => i !== index));
  }

  async function onCreateQuiz(e) {
    e.preventDefault();
    console.log("onCreateQuiz called");
    console.log("lessonId:", lessonId);
    console.log("qTitle:", qTitle);
    console.log("questionsList:", questionsList);

    if (!lessonId) {
      console.log("STOPPED: No lesson selected");
      return alert("Select a lesson first");
    }

    if (!qTitle.trim()) {
      console.log("STOPPED: No quiz title");
      return alert("Quiz title is required");
    }

    let finalQuestions = [...questionsList];
    console.log("finalQuestions before check:", finalQuestions);

    // Check if there is data in the form that hasn't been added yet
    if (qq.trim()) {
      const confirmAdd = window.confirm("You have a question typed but not added. Include it in the quiz?");
      if (confirmAdd) {
        let questionPayload = {
          question: qq,
          type: qType,
        };

        if (qType === "mcq") {
          const options = [opt1, opt2, opt3, opt4].map((x) => x.trim()).filter(Boolean);
          if (options.length < 2) return alert("Pending question needs at least 2 options");
          if (correctIndex < 0 || correctIndex >= options.length) return alert("Pending question: Correct option index invalid");
          questionPayload.options = options;
          questionPayload.correctIndex = Number(correctIndex);
        } else {
          if (!shortAnswer.trim()) return alert("Pending question: Correct answer is required");
          questionPayload.correctAnswer = shortAnswer.trim();
        }
        finalQuestions.push(questionPayload);
      }
    }

    if (finalQuestions.length === 0) {
      console.log("STOPPED: No questions in quiz");
      return alert("Please add at least one question to the quiz.");
    }

    try {
      console.log("Sending Quiz Payload:", JSON.stringify({
        title: qTitle,
        timeLimitMinutes: Number(qTime || 0),
        totalMarks: Number(qMarks || 0),
        questions: finalQuestions,
      }, null, 2));

      const created = await createQuiz(lessonId, {
        title: qTitle,
        timeLimitMinutes: Number(qTime || 0),
        totalMarks: Number(qMarks || 0),
        questions: finalQuestions,
      });

      console.log("Quiz created successfully:", created);
      alert("Quiz Created Successfully!");
      setQuizzes((prev) => [created, ...prev]);

      // Reset all
      setQTitle("");
      setQuestionsList([]);
      setQQ("");
      setOpt1("");
      setOpt2("");
      setOpt3("");
      setOpt4("");
      setCorrectIndex(1);
      setShortAnswer("");
    } catch (e2) {
      console.error("Create quiz error:", e2);
      const msg = e2?.response?.data?.message || e2.message || "Create quiz failed";
      alert("Error creating quiz: " + msg);
      setError(msg);
    }
  }

  async function onToggleQuiz(id) {
    try {
      setError("");
      const updated = await toggleQuizPublish(id);
      setQuizzes((prev) => prev.map((q) => (q._id === id ? updated : q)));
    } catch (e) {
      setError(e?.response?.data?.message || e.message || "Publish toggle failed");
    }
  }

  async function onDeleteQuiz(id) {
    const ok = window.confirm("Delete this quiz?");
    if (!ok) return;

    try {
      setError("");
      await deleteQuiz(id);
      setQuizzes((prev) => prev.filter((q) => q._id !== id));
    } catch (e) {
      setError(e?.response?.data?.message || e.message || "Delete failed");
    }
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div>
        <h2 style={{ margin: 0 }}>Task Module</h2>
        <p style={{ margin: "6px 0 0", color: "#666" }}>
          Create assignments and quizzes for each lesson
        </p>
      </div>

      {error && (
        <div style={alertError}>
          <b>Error:</b> {error}
        </div>
      )}

      {/* Selectors */}
      <Card>
        <h3 style={{ marginTop: 0 }}>Select Lesson</h3>

        {loadingCourses ? (
          <p style={{ color: "#666" }}>Loading courses...</p>
        ) : courses.length === 0 ? (
          <p style={{ color: "#666" }}>No courses found. Create course + content first.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            <div>
              <label style={label}>Course</label>
              <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={select}>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={label}>Module</label>
              <select
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
                style={select}
                disabled={loadingModules || modules.length === 0}
              >
                {modules.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.order}. {m.title}
                  </option>
                ))}
              </select>
              {modules.length === 0 && !loadingModules && (
                <p style={{ color: "#666", marginTop: 8 }}>No modules for this course.</p>
              )}
            </div>

            <div>
              <label style={label}>Lesson</label>
              <select
                value={lessonId}
                onChange={(e) => setLessonId(e.target.value)}
                style={select}
                disabled={loadingLessons || lessons.length === 0}
              >
                {lessons.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.order}. {l.title}
                  </option>
                ))}
              </select>
              {lessons.length === 0 && !loadingLessons && (
                <p style={{ color: "#666", marginTop: 8 }}>No lessons in this module.</p>
              )}
            </div>

            <div style={{ fontSize: 12, color: "#777" }}>
              Selected: <b>{selectedCourse?.title || "-"}</b> → <b>{selectedModule?.title || "-"}</b> →{" "}
              <b>{selectedLesson?.title || "-"}</b>
            </div>
          </div>
        )}
      </Card>

      {/* Assignments */}
      <Card>
        <h3 style={{ marginTop: 0 }}>Assignments</h3>

        {!lessonId ? (
          <p style={{ color: "#666" }}>Select a lesson to manage assignments.</p>
        ) : (
          <>
            <form onSubmit={onCreateAssignment} style={{ display: "grid", gap: 10 }}>
              <div style={grid2}>
                <div>
                  <label style={label}>Title *</label>
                  <input value={aTitle} onChange={(e) => setATitle(e.target.value)} style={input} />
                </div>
                <div>
                  <label style={label}>Total Marks</label>
                  <input
                    type="number"
                    min={0}
                    value={aMarks}
                    onChange={(e) => setAMarks(e.target.value)}
                    style={input}
                  />
                </div>
              </div>

              <div>
                <label style={label}>Instructions</label>
                <textarea
                  value={aInstructions}
                  onChange={(e) => setAInstructions(e.target.value)}
                  style={textarea}
                  placeholder="Explain what students should do..."
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button style={primaryBtn}>Add Assignment</button>
              </div>
            </form>

            {loadingTasks ? (
              <p style={{ color: "#666", marginTop: 12 }}>Loading tasks...</p>
            ) : assignments.length === 0 ? (
              <p style={{ color: "#666", marginTop: 12 }}>No assignments yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
                {assignments.map((a) => (
                  <div key={a._id} style={row}>
                    <div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <b>{a.title}</b>
                        <span style={badge}>{a.status}</span>
                        <span style={{ fontSize: 12, color: "#777" }}>{a.totalMarks} marks</span>
                      </div>
                      {a.instructions ? <div style={{ color: "#555" }}>{a.instructions}</div> : null}
                      <div style={{ fontSize: 12, color: "#777" }}>ID: {a._id}</div>
                    </div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                      <button style={secondaryBtn} type="button" onClick={() => onToggleAssignment(a._id)}>
                        {a.status === "published" ? "Unpublish" : "Publish"}
                      </button>
                      <button style={dangerBtn} type="button" onClick={() => onDeleteAssignment(a._id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Card>

      {/* Quizzes */}
      <Card>
        <h3 style={{ marginTop: 0 }}>Quizzes</h3>

        {!lessonId ? (
          <p style={{ color: "#666" }}>Select a lesson to manage quizzes.</p>
        ) : (
          <>
            {/* AI Quiz Generator */}
            <div style={{
              background: "linear-gradient(135deg, #f3e7ff 0%, #e9d5ff 100%)",
              padding: "16px",
              borderRadius: "12px",
              border: "2px solid #a78bfa",
              marginBottom: "20px"
            }}>
              <h4 style={{ margin: "0 0 12px 0", color: "#7c3aed", display: "flex", alignItems: "center", gap: 8 }}>
                ✨ AI Quiz Generator
              </h4>
              <div style={grid2}>
                <div>
                  <label style={label}>Topic</label>
                  <input
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    style={input}
                    placeholder="e.g., React Hooks, Photosynthesis, World War II"
                  />
                </div>
                <div>
                  <label style={label}>Number of Questions</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={aiNumQuestions}
                    onChange={(e) => setAiNumQuestions(e.target.value)}
                    style={input}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleGenerateQuiz}
                disabled={aiGenerating}
                style={{
                  marginTop: "12px",
                  padding: "10px 20px",
                  borderRadius: "10px",
                  border: "none",
                  background: "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)",
                  color: "#fff",
                  cursor: aiGenerating ? "not-allowed" : "pointer",
                  fontWeight: 700,
                  opacity: aiGenerating ? 0.6 : 1
                }}
              >
                {aiGenerating ? "Generating..." : "🚀 Generate Questions"}
              </button>
            </div>

            <form onSubmit={onCreateQuiz} style={{ display: "grid", gap: 10 }}>
              <div style={grid2}>
                <div>
                  <label style={label}>Quiz Title *</label>
                  <input value={qTitle} onChange={(e) => setQTitle(e.target.value)} style={input} />
                </div>
                <div>
                  <label style={label}>Time Limit (min)</label>
                  <input
                    type="number"
                    min={0}
                    value={qTime}
                    onChange={(e) => setQTime(e.target.value)}
                    style={input}
                  />
                </div>
              </div>

              <div style={grid2}>
                <div>
                  <label style={label}>Total Marks</label>
                  <input
                    type="number"
                    min={0}
                    value={qMarks}
                    onChange={(e) => setQMarks(e.target.value)}
                    style={input}
                  />
                </div>
              </div>

              <div>
                <label style={label}>Question</label>
                <input value={qq} onChange={(e) => setQQ(e.target.value)} style={input} />
              </div>

              <div style={{ marginTop: 10 }}>
                <label style={label}>Question Type</label>
                <select value={qType} onChange={(e) => setQType(e.target.value)} style={select}>
                  <option value="mcq">Multiple Choice (MCQ)</option>
                  <option value="short_answer">Short Answer</option>
                </select>
              </div>

              {qType === "mcq" ? (
                <>
                  <div style={grid2}>
                    <div>
                      <label style={label}>Option 1</label>
                      <input value={opt1} onChange={(e) => setOpt1(e.target.value)} style={input} />
                    </div>
                    <div>
                      <label style={label}>Option 2</label>
                      <input value={opt2} onChange={(e) => setOpt2(e.target.value)} style={input} />
                    </div>
                  </div>

                  <div style={grid2}>
                    <div>
                      <label style={label}>Option 3</label>
                      <input value={opt3} onChange={(e) => setOpt3(e.target.value)} style={input} />
                    </div>
                    <div>
                      <label style={label}>Option 4</label>
                      <input value={opt4} onChange={(e) => setOpt4(e.target.value)} style={input} />
                    </div>
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <label style={label}>Correct Option Index (0-3)</label>
                    <input
                      type="number"
                      min={0}
                      max={3}
                      value={correctIndex}
                      onChange={(e) => setCorrectIndex(e.target.value)}
                      style={input}
                    />
                  </div>
                </>
              ) : (
                <div style={{ marginTop: 10 }}>
                  <label style={label}>Correct Answer (Exact Match)</label>
                  <input
                    value={shortAnswer}
                    onChange={(e) => setShortAnswer(e.target.value)}
                    style={input}
                    placeholder="e.g. HyperText Markup Language"
                  />
                  <small style={{ color: "#777" }}>Student answer must match this exactly (case-insensitive).</small>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20 }}>
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  style={{ ...secondaryBtn, background: "#f0f9ff", borderColor: "#bae6fd", color: "#0284c7" }}
                >
                  + Add Question
                </button>

                <button type="submit" style={primaryBtn}>Create Quiz ({questionsList.length} Qs)</button>
              </div>
            </form>

            {/* Questions Preview List */}
            {questionsList.length > 0 && (
              <div style={{ marginTop: 20, padding: 10, background: "#f8fafc", borderRadius: 8, border: "1px dashed #cbd5e1" }}>
                <h4 style={{ marginTop: 0, marginBottom: 10, color: "#334155" }}>Questions Added ({questionsList.length})</h4>
                <div style={{ display: "grid", gap: 8 }}>
                  {questionsList.map((q, idx) => (
                    <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "8px 12px", borderRadius: 6, border: "1px solid #e2e8f0" }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{idx + 1}. {q.question}</div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>{q.type.toUpperCase()}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(idx)}
                        style={{ border: "none", background: "none", color: "#ef4444", cursor: "pointer", fontSize: 18 }}
                        title="Remove"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {loadingTasks ? (
              <p style={{ color: "#666", marginTop: 12 }}>Loading tasks...</p>
            ) : quizzes.length === 0 ? (
              <p style={{ color: "#666", marginTop: 12 }}>No quizzes yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
                {quizzes.map((q) => (
                  <div key={q._id} style={row}>
                    <div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <b>{q.title}</b>
                        <span style={badge}>{q.status}</span>
                        <span style={{ fontSize: 12, color: "#777" }}>
                          {q.timeLimitMinutes} min • {q.totalMarks} marks • {q.questions?.length || 0} questions
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: "#777" }}>ID: {q._id}</div>
                    </div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                      <button style={secondaryBtn} type="button" onClick={() => onToggleQuiz(q._id)}>
                        {q.status === "published" ? "Unpublish" : "Publish"}
                      </button>
                      <button style={dangerBtn} type="button" onClick={() => onDeleteQuiz(q._id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Card>
    </div >
  );
}

/* UI helper */
function Card({ children }) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #eee",
        borderRadius: 14,
        padding: 16,
        boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
      }}
    >
      {children}
    </div>
  );
}

/* styles */
// ✅ responsive grid
const grid2 = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10 };

const label = { display: "block", fontSize: 13, color: "#666", marginBottom: 6 };

const input = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #ddd",
  outline: "none",
};

const select = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #ddd",
  background: "#fff",
  cursor: "pointer",
};

const textarea = {
  width: "100%",
  minHeight: 80,
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #ddd",
  outline: "none",
  resize: "vertical",
};

const primaryBtn = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "none",
  background: "#7c3aed",
  color: "#fff",
  cursor: "pointer",
  fontWeight: 800,
};

const secondaryBtn = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #ddd",
  background: "#fff",
  cursor: "pointer",
  fontWeight: 800,
};

const dangerBtn = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #ffdddd",
  background: "#fff5f5",
  cursor: "pointer",
  fontWeight: 900,
};

const badge = {
  padding: "4px 10px",
  borderRadius: 999,
  border: "1px solid #eee",
  background: "#fff",
  fontSize: 12,
  fontWeight: 900,
};

const row = {
  display: "grid",
  gridTemplateColumns: "1fr auto",
  gap: 12,
  alignItems: "center",
  padding: 12,
  borderRadius: 14,
  border: "1px solid #eee",
  background: "#fafafa",
};

const alertError = {
  padding: 12,
  borderRadius: 12,
  border: "1px solid #ffd6d6",
  background: "#fff0f0",
  color: "#900",
};
