import { useEffect, useState } from "react";
import { getCourses } from "../../services/course.service";
import { getSubmissions, gradeSubmission } from "../../services/task.service";
import { generateFeedback, checkGrammar } from "../../services/ai.service";

export default function SubmissionModule() {
    const [courses, setCourses] = useState([]);
    const [courseId, setCourseId] = useState("");
    const [taskType, setTaskType] = useState("");
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Grade Modal
    const [selected, setSelected] = useState(null);
    const [grade, setGrade] = useState(0);
    const [feedback, setFeedback] = useState("");
    const [saving, setSaving] = useState(false);
    const [aiLoading, setAiLoading] = useState(false);
    const [grammarResult, setGrammarResult] = useState(null);

    useEffect(() => {
        (async () => {
            try {
                setLoading(true);
                const c = await getCourses();
                setCourses(c || []);
            } catch (e) {
                setError("Failed to load courses");
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    useEffect(() => {
        loadSubmissions();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId, taskType]);

    async function loadSubmissions() {
        try {
            setLoading(true);
            setError("");
            const data = await getSubmissions(courseId, taskType);
            setSubmissions(data || []);
        } catch (e) {
            console.error("Submissions error:", e);
            const errorMsg = e?.response?.data?.message || e.message || "Failed to load submissions";
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    }

    function openGrade(sub) {
        setSelected(sub);
        setGrade(sub.marksObtained || 0);
        setFeedback(sub.feedback || "");
        setGrammarResult(null);
    }

    async function handleGenerateFeedback() {
        if (!selected) return;

        try {
            setAiLoading(true);
            const result = await generateFeedback(
                selected.taskId?.title || "Assignment",
                selected.answerText || "No content"
            );
            setFeedback(result.feedback);
        } catch (e) {
            alert("Failed to generate feedback: " + (e.response?.data?.message || e.message));
        } finally {
            setAiLoading(false);
        }
    }

    async function handleCheckGrammar() {
        if (!selected?.answerText) return;

        try {
            setAiLoading(true);
            const result = await checkGrammar(selected.answerText);
            setGrammarResult(result);
        } catch (e) {
            alert("Failed to check grammar: " + (e.response?.data?.message || e.message));
        } finally {
            setAiLoading(false);
        }
    }

    async function handleSaveGrade(e) {
        e.preventDefault();
        if (!selected) return;

        try {
            setSaving(true);
            const updated = await gradeSubmission(selected._id, {
                marksObtained: Number(grade),
                feedback: feedback
            });

            setSubmissions(prev => prev.map(s => s._id === selected._id ? { ...s, ...updated } : s));
            setSelected(null);
            alert("Grade saved successfully!");
        } catch (e) {
            alert("Failed to save grade");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div style={{ display: "grid", gap: 20 }}>
            <div>
                <h2 style={{ margin: 0 }}>Student Submissions</h2>
                <p style={{ margin: "6px 0 0", color: "#666" }}>Grade and review student assignments and quizzes</p>
            </div>

            {error && <div style={alertError}>{error}</div>}

            <div style={filterBar}>
                <div style={{ display: "grid", gap: 6 }}>
                    <label style={label}>Filter by Course</label>
                    <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={select}>
                        <option value="">All Courses</option>
                        {courses.map(c => (
                            <option key={c._id} value={c._id}>{c.title}</option>
                        ))}
                    </select>
                </div>

                <div style={{ display: "grid", gap: 6 }}>
                    <label style={label}>Task Type</label>
                    <select value={taskType} onChange={(e) => setTaskType(e.target.value)} style={select}>
                        <option value="">All Types</option>
                        <option value="assignment">Assignment</option>
                        <option value="quiz">Quiz</option>
                    </select>
                </div>

                <div style={{ display: "flex", alignItems: "flex-end" }}>
                    <button style={btnOutline} onClick={loadSubmissions}>Refresh</button>
                </div>
            </div>

            <div style={card}>
                {loading ? (
                    <p>Loading submissions...</p>
                ) : submissions.length === 0 ? (
                    <p style={{ color: "#666", textAlign: "center", padding: 40 }}>No submissions found for the selected filters.</p>
                ) : (
                    <div style={{ overflowX: "auto" }}>
                        <table style={table}>
                            <thead>
                                <tr style={thead}>
                                    <th style={th}>Student</th>
                                    <th style={th}>Course / Task</th>
                                    <th style={th}>Type</th>
                                    <th style={th}>Date</th>
                                    <th style={th}>Grade</th>
                                    <th style={th}>Status</th>
                                    <th style={th}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {submissions.map(s => (
                                    <tr key={s._id} style={trow}>
                                        <td style={td}>
                                            <b>{s.studentId?.name || "Unknown"}</b>
                                            <div style={{ fontSize: 11, color: "#777" }}>{s.studentId?.email}</div>
                                        </td>
                                        <td style={td}>
                                            <div style={{ fontSize: 12, color: "#777" }}>{s.courseId?.title}</div>
                                            <b>{s.taskId?.title || "Task Deleted"}</b>
                                        </td>
                                        <td style={td}>
                                            <span style={{ ...badge, background: s.taskType === 'quiz' ? '#eff6ff' : '#fef2f2', color: s.taskType === 'quiz' ? '#1e40af' : '#991b1b' }}>
                                                {s.taskType}
                                            </span>
                                        </td>
                                        <td style={td}>{new Date(s.submittedAt).toLocaleDateString()}</td>
                                        <td style={td}>
                                            <span style={{ fontWeight: 900, color: s.status === 'graded' ? '#059669' : '#666' }}>
                                                {s.marksObtained} / {s.totalMarks}
                                            </span>
                                        </td>
                                        <td style={td}>
                                            <span style={{ ...badge, background: s.status === 'graded' ? '#ecfdf5' : '#fff7ed', color: s.status === 'graded' ? '#065f46' : '#9a3412' }}>
                                                {s.status}
                                            </span>
                                        </td>
                                        <td style={td}>
                                            <button style={btnPrimary} onClick={() => openGrade(s)}>Review</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Grade Modal */}
            {selected && (
                <div style={overlay}>
                    <div style={modal}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                            <h3 style={{ margin: 0 }}>Review Submission</h3>
                            <button style={{ border: "none", background: "none", cursor: "pointer", fontSize: 20 }} onClick={() => setSelected(null)}>&times;</button>
                        </div>

                        <div style={{ display: "grid", gap: 14, maxHeight: "70vh", overflowY: "auto", paddingRight: 8 }}>
                            <div style={infoBox}>
                                <div><b>Student:</b> {selected.studentId?.name} ({selected.studentId?.email})</div>
                                <div><b>Task:</b> {selected.taskId?.title} ({selected.taskType})</div>
                            </div>

                            {selected.taskType === 'assignment' ? (
                                <div style={submissionBox}>
                                    <h4 style={{ marginTop: 0 }}>Submission Content</h4>
                                    {selected.answerText && (
                                        <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, whiteSpace: "pre-wrap", marginBottom: 12, border: "1px solid #e2e8f0" }}>
                                            {selected.answerText}
                                        </div>
                                    )}
                                    {selected.fileUrl && (
                                        <a href={selected.fileUrl} target="_blank" rel="noreferrer" style={btnLink}>
                                            📎 View Uploaded File
                                        </a>
                                    )}
                                    {!selected.answerText && !selected.fileUrl && <p style={{ color: "#999" }}>No content submitted.</p>}

                                    {selected.answerText && (
                                        <div style={{ marginTop: 12 }}>
                                            <button
                                                type="button"
                                                style={btnAI}
                                                onClick={handleCheckGrammar}
                                                disabled={aiLoading}
                                            >
                                                {aiLoading ? "Checking..." : "🔍 Check Grammar"}
                                            </button>

                                            {grammarResult && (
                                                <div style={{
                                                    marginTop: 10,
                                                    padding: 10,
                                                    background: grammarResult.isAcceptable ? "#ecfdf5" : "#fef2f2",
                                                    border: `1px solid ${grammarResult.isAcceptable ? "#d1fae5" : "#fee2e2"}`,
                                                    borderRadius: 8,
                                                    fontSize: 13
                                                }}>
                                                    <b>{grammarResult.summary}</b>
                                                    <div style={{ marginTop: 4, color: "#666" }}>
                                                        Score: {(grammarResult.score * 100).toFixed(1)}%
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div style={submissionBox}>
                                    <h4 style={{ marginTop: 0 }}>Quiz Summary</h4>
                                    <p>Students answers are auto-graded. Below are the marks awarded.</p>
                                    <div style={{ fontSize: 24, fontWeight: 900, color: "#7c3aed" }}>
                                        {selected.marksObtained} / {selected.totalMarks}
                                    </div>
                                </div>
                            )}

                            <form onSubmit={handleSaveGrade} style={{ display: "grid", gap: 12, borderTop: "1px solid #eee", paddingTop: 16 }}>
                                <div>
                                    <label style={label}>Grade / Marks</label>
                                    <input
                                        type="number"
                                        value={grade}
                                        onChange={(e) => setGrade(e.target.value)}
                                        style={input}
                                        max={selected.totalMarks}
                                        min={0}
                                    />
                                    <small style={{ color: "#777" }}>Max marks: {selected.totalMarks}</small>
                                </div>
                                <div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                                        <label style={label}>Trainer Feedback</label>
                                        {selected.taskType === 'assignment' && selected.answerText && (
                                            <button
                                                type="button"
                                                style={btnAI}
                                                onClick={handleGenerateFeedback}
                                                disabled={aiLoading}
                                            >
                                                {aiLoading ? "Generating..." : "✨ AI Generate"}
                                            </button>
                                        )}
                                    </div>
                                    <textarea
                                        value={feedback}
                                        onChange={(e) => setFeedback(e.target.value)}
                                        style={textarea}
                                        placeholder="Enter feedback for the student..."
                                    />
                                </div>
                                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
                                    <button type="button" style={btnOutline} onClick={() => setSelected(null)}>Cancel</button>
                                    <button type="submit" style={btnDark} disabled={saving}>{saving ? "Saving..." : "Save Grade & Feedback"}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const filterBar = { display: "flex", gap: 14, flexWrap: "wrap", background: "#fff", padding: "16px", borderRadius: "16px", border: "1px solid #eee" };
const card = { background: "#fff", border: "1px solid #eee", borderRadius: "16px", padding: "16px" };
const label = { fontSize: 12, fontWeight: 800, color: "#666", textTransform: "uppercase" };
const select = { padding: "10px 14px", borderRadius: "10px", border: "1px solid #ddd", background: "#fff", minWidth: 200 };
const input = { width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1px solid #ddd", marginTop: 6 };
const textarea = { width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1px solid #ddd", marginTop: 6, minHeight: 80 };

const table = { width: "100%", borderCollapse: "collapse" };
const thead = { textAlign: "left", fontSize: 13, background: "#fafafa" };
const th = { padding: "12px", color: "#666" };
const td = { padding: "12px", borderTop: "1px solid #f3f4f6", fontSize: 14 };
const trow = { transition: "background 0.2s" };

const badge = { padding: "4px 8px", borderRadius: "6px", fontSize: 11, fontWeight: 700, textTransform: "uppercase" };
const btnPrimary = { padding: "6px 14px", borderRadius: "8px", border: "none", background: "#7c3aed", color: "#fff", cursor: "pointer", fontWeight: 700 };
const btnOutline = { padding: "8px 14px", borderRadius: "10px", border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontWeight: 700 };
const btnDark = { padding: "10px 18px", borderRadius: "10px", border: "none", background: "#1f2937", color: "#fff", cursor: "pointer", fontWeight: 700 };
const btnLink = { display: "inline-block", color: "#2563eb", textDecoration: "none", fontWeight: 600, marginTop: 8 };
const btnAI = { padding: "6px 12px", borderRadius: "8px", border: "1px solid #a78bfa", background: "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)", color: "#fff", cursor: "pointer", fontWeight: 700, fontSize: 12 };

const overlay = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "grid", placeItems: "center", zIndex: 1000, padding: 20 };
const modal = { background: "#fff", borderRadius: "20px", width: "min(600px, 100%)", padding: "24px", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" };
const infoBox = { background: "#f3f4f6", padding: "12px", borderRadius: "12px", fontSize: 13, display: "grid", gap: 4 };
const submissionBox = { marginTop: 8 };
const alertError = { padding: "12px", background: "#fef2f2", color: "#991b1b", borderRadius: "10px", border: "1px solid #fee2e2" };
