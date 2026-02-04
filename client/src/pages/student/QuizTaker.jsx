import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import { getQuiz, submitQuiz } from '../../services/student.service';
import { useAuth } from '../../context/AuthContext'; // Import Auth

const QuizTaker = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth(); // Get user for watermark

    const [quiz, setQuiz] = useState(null);
    const [submission, setSubmission] = useState(null);
    const [answers, setAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [timeLeft, setTimeLeft] = useState(null); // Timer State

    // --- PROCTORING STATE ---
    const [warnings, setWarnings] = useState(0);
    const [violationMsg, setViolationMsg] = useState(null);
    const canvasRef = useRef(null);
    const timerRef = useRef(null); // Timer Ref

    // --- EXAM FLOW STATE ---
    const [currentStep, setCurrentStep] = useState(0);
    const [shuffledIndices, setShuffledIndices] = useState([]);

    // --- ANTI-CHEAT HANDLERS ---
    const preventAction = (e) => {
        e.preventDefault();
        alert("Action disabled during quiz!");
    };

    const userInfo = user ? `${user.name} (${user.email})` : "Student ID: 12345";

    useEffect(() => {
        loadData();

        // Prevent context menu (Right Click)
        const handleContextMenu = (e) => e.preventDefault();
        document.addEventListener('contextmenu', handleContextMenu);

        // Tab Switching / Blur Detection
        const handleVisibilityChange = () => {
            if (document.hidden) handleViolation("Tab switching is prohibited!");
        };
        const handleBlur = () => {
            handleViolation("Focus lost! Please stay on the quiz.");
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleBlur);

        return () => {
            document.removeEventListener('contextmenu', handleContextMenu);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleBlur);
            stopLockdown();
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [id]);

    // Timer Logic
    useEffect(() => {
        if (timeLeft === 0 && !submission && !submitting) {
            handleAutoSubmit();
        }
        if (timeLeft > 0 && !submission && !submitting) {
            timerRef.current = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
            return () => clearTimeout(timerRef.current);
        }
    }, [timeLeft]);

    // Shuffle Logic
    useEffect(() => {
        if (quiz?.questions) {
            const indices = [...Array(quiz.questions.length).keys()];
            // Fisher-Yates Shuffle
            for (let i = indices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [indices[i], indices[j]] = [indices[j], indices[i]];
            }
            setShuffledIndices(indices);
        }
    }, [quiz]);

    const handleAutoSubmit = () => {
        alert("Time is up! Submitting your quiz.");
        handleSubmit();
    };

    async function loadData() {
        try {
            const data = await getQuiz(id);
            setQuiz(data.quiz);
            setSubmission(data.submission);
            if (data.quiz && !data.submission) {
                setTimeLeft(data.quiz.timeLimitMinutes * 60);
            }
        } catch (error) {
            console.error("Failed to load quiz", error);
        } finally {
            setLoading(false);
        }
    }

    // --- PROCTORING LOGIC ---
    const startProctoring = async () => {
        try {
            await document.documentElement.requestFullscreen(); // Force Fullscreen
        } catch (err) {
            alert("This quiz requires Fullscreen. Please grant permissions.");
            console.error("Proctoring error:", err);
        }
    };

    const stopLockdown = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(err => console.log(err));
        }
    };

    useEffect(() => {
        const handleFullscreenChange = () => {
            if (!document.fullscreenElement && !submission && !submitting) {
                handleViolation("You exited fullscreen mode!");
            }
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, [submission, submitting]);

    const handleViolation = (msg) => {
        // If already submitted, ignore
        if (submission || submitting) return;

        setWarnings(prev => {
            const newCount = prev + 1;
            setViolationMsg(`${msg} (Warning ${newCount}/3)`);

            // Auto-dismiss warning after 3s
            setTimeout(() => setViolationMsg(null), 3000);

            if (newCount >= 3) {
                alert("Security Violation Limit Reached! Auto-submitting quiz.");
                handleSubmit();
            }
            return newCount;
        });
    };

    const handleOptionSelect = (qIdx, optIdx) => {
        setAnswers(prev => ({ ...prev, [qIdx]: optIdx }));
    };

    const handleMultiSelect = (qIdx, optIdx) => {
        setAnswers(prev => {
            const current = prev[qIdx] || [];
            if (current.includes(optIdx)) {
                return { ...prev, [qIdx]: current.filter(i => i !== optIdx) };
            } else {
                return { ...prev, [qIdx]: [...current, optIdx] };
            }
        });
    };

    const handleShortAnswer = (qIdx, val) => {
        setAnswers(prev => ({ ...prev, [qIdx]: val }));
    };

    const handleNext = () => {
        if (currentStep < quiz.questions.length - 1) setCurrentStep(prev => prev + 1);
    };

    const handlePrev = () => {
        if (currentStep > 0) setCurrentStep(prev => prev - 1);
    };

    async function handleSubmit() {
        // Guard against double submission
        if (submitting) return;

        if (Object.keys(answers).length < (quiz?.questions?.length || 0) && warnings < 3) {
            if (!window.confirm("You haven't answered all questions. Submit anyway?")) return;
        }

        setSubmitting(true);
        const answersArray = quiz.questions.map((_, idx) => answers[idx] ?? -1);

        try {
            const res = await submitQuiz(id, { answers: answersArray });
            setSubmission(res.submission || { marksObtained: res.score, totalMarks: res.total }); // Fallback
            stopLockdown();
            alert(`Quiz Submitted!`);
        } catch (error) {
            alert(error.response?.data?.message || "Submission failed");
            setSubmitting(false);
        }
    }

    if (loading) return <div className="p-8 text-center">Loading quiz...</div>;
    if (!quiz) return <div className="p-8 text-center">Quiz not found</div>;

    // --- BLOCKED IF NOT IN FULLSCREEN ---
    const isFullscreen = !!document.fullscreenElement;

    if (!submission && !isFullscreen) {
        return (
            <div className="max-w-md mx-auto mt-20 p-8 text-center bg-white rounded-2xl border border-gray-100 shadow-xl">
                <div className="text-4xl mb-4">🔒</div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Lockdown Mode Required</h1>
                <p className="text-gray-500 mb-6">
                    This quiz requires <strong>Fullscreen Mode</strong>.
                    <br /><span className="text-xs text-red-500">Exiting fullscreen or switching tabs will be recorded as a violation.</span>
                </p>
                <Button onClick={startProctoring} className="w-full">Enter Fullscreen & Start</Button>
            </div>
        );
    }

    if (submission) {
        const isPassed = submission.marksObtained >= (quiz.passingMarks || 40);
        return (
            <div className="max-w-2xl mx-auto p-8 text-center bg-white rounded-2xl border border-gray-100 shadow-sm mt-8">
                <div className="text-6xl mb-4">{isPassed ? '🏆' : '📚'}</div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    {isPassed ? 'Quiz Passed!' : 'Quiz Completed'}
                </h1>
                <p className={`text-lg font-bold mb-6 ${isPassed ? 'text-green-600' : 'text-red-600'}`}>
                    {isPassed ? 'Congratulations!' : 'Keep practicing to improve your score.'}
                </p>
                <p className="text-gray-500 mb-6 font-medium">
                    You scored <span className="text-primary-600 text-xl">{submission.marksObtained}</span> / {submission.totalMarks || quiz.totalMarks}
                    <br />
                    <span className="text-xs text-gray-400">Passing score: {quiz.passingMarks || 40}</span>
                </p>
                <div className="flex justify-center gap-4">
                    <Button onClick={() => navigate('/student/tasks')} className="!w-auto">Back to Tasks</Button>
                </div>
            </div>
        );
    }

    // --- ACTIVE QUESTION ---
    const activeQIdx = shuffledIndices[currentStep];
    const activeQ = quiz.questions[activeQIdx];

    // --- WATERMARK GENERATION ---
    const watermarkText = `${user?.email || 'Student'} - ${new Date().toLocaleDateString()}`;

    return (
        <div
            className={`max-w-3xl mx-auto space-y-6 pb-20 select-none relative transition-all duration-300 ${violationMsg ? 'blur-sm grayscale pointer-events-none' : ''}`}
            onContextMenu={preventAction}
            onCopy={preventAction}
            onCut={preventAction}
            onPaste={preventAction}
        >


            {/* HIDDEN CANVAS FOR SNAPSHOTS */}
            <canvas ref={canvasRef} className="hidden" />

            {/* VIOLATION WARNING */}
            {violationMsg && (
                <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-red-600 text-white px-8 py-6 rounded-2xl shadow-2xl z-[100] animate-bounce text-center">
                    <div className="text-4xl mb-2">⚠️</div>
                    <div className="font-bold text-xl">{violationMsg}</div>
                    <div className="text-sm mt-2 opacity-80">Click inside window to resume</div>
                </div>
            )}

            <Button onClick={() => {
                if (window.confirm("Exit quiz? Progress will be lost.")) {
                    stopLockdown();
                    navigate(-1);
                }
            }} className="!w-auto !bg-transparent !text-gray-500 hover:!text-gray-900 mb-4 px-0">
                ← Exit Quiz
            </Button>

            <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-gray-100 shadow-sm sticky top-20 z-10">
                <div>
                    <h1 className="text-xl font-bold text-gray-900">{quiz.title}</h1>
                    <div className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                        Lockdown Active
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    {timeLeft !== null && (
                        <div className={`text-right ${timeLeft < 60 ? 'text-red-500 animate-pulse' : 'text-gray-700'}`}>
                            <span className="text-xs font-bold uppercase block opacity-50">Time Left</span>
                            <span className="text-xl font-mono font-bold">
                                {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                            </span>
                        </div>
                    )}
                    <div className="text-right">
                        <span className="text-xs font-bold text-gray-400 uppercase">Question</span>
                        <div className="text-primary-600 font-bold">{currentStep + 1} / {quiz.questions.length}</div>
                    </div>
                </div>
            </div>

            {/* ACTIVE QUESTION CARD */}
            {activeQ && (
                <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm min-h-[400px] flex flex-col">
                    <div className="flex gap-4 mb-6">
                        <span className="bg-gray-100 text-gray-600 w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 text-lg">
                            {currentStep + 1}
                        </span>
                        <div className="flex-1">
                            <h3 className="text-xl font-semibold text-gray-900 pt-2">{activeQ.question}</h3>
                            {activeQ.type === 'multi' && <p className="text-xs text-blue-500 mt-1">Multiple answers possible</p>}
                            {activeQ.type === 'short_answer' && <p className="text-xs text-purple-500 mt-1">Type your exact answer</p>}
                        </div>
                    </div>

                    <div className="space-y-4 pl-14 flex-1">
                        {activeQ.type === 'mcq' && activeQ.options.map((opt, optIdx) => (
                            <label
                                key={optIdx}
                                className={`flex items-center gap-4 p-5 rounded-xl border cursor-pointer transition-all hover:scale-[1.01] ${answers[activeQIdx] === optIdx
                                    ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500 shadow-sm'
                                    : 'border-gray-200 hover:bg-gray-50'
                                    }`}
                            >
                                <div className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${answers[activeQIdx] === optIdx ? 'border-primary-600' : 'border-gray-300'}`}>
                                    {answers[activeQIdx] === optIdx && <div className="w-3 h-3 bg-primary-600 rounded-full" />}
                                </div>
                                <input
                                    type="radio"
                                    name={`q-${activeQIdx}`}
                                    className="hidden"
                                    onChange={() => handleOptionSelect(activeQIdx, optIdx)}
                                    checked={answers[activeQIdx] === optIdx}
                                />
                                <span className="text-gray-700 text-lg">{opt}</span>
                            </label>
                        ))}

                        {activeQ.type === 'multi' && activeQ.options.map((opt, optIdx) => (
                            <label
                                key={optIdx}
                                className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all ${answers[activeQIdx]?.includes(optIdx)
                                    ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500'
                                    : 'border-gray-200 hover:bg-gray-50'
                                    }`}
                            >
                                <div className={`w-5 h-5 rounded border flex items-center justify-center ${answers[activeQIdx]?.includes(optIdx) ? 'border-primary-600 bg-primary-600' : 'border-gray-300'
                                    }`}>
                                    {answers[activeQIdx]?.includes(optIdx) && <div className="w-2 h-2 bg-white" />}
                                </div>
                                <input
                                    type="checkbox"
                                    className="hidden"
                                    onChange={() => handleMultiSelect(activeQIdx, optIdx)}
                                    checked={answers[activeQIdx]?.includes(optIdx)}
                                />
                                <span className="text-gray-700">{opt}</span>
                            </label>
                        ))}

                        {activeQ.type === 'short_answer' && (
                            <textarea
                                className="w-full p-4 rounded-xl border border-gray-200 focus:border-primary-500 outline-none transition-all text-lg min-h-[150px]"
                                placeholder="Type your answer here..."
                                value={answers[activeQIdx] || ''}
                                onChange={(e) => handleShortAnswer(activeQIdx, e.target.value)}
                            />
                        )}
                    </div>
                </div>
            )}

            {/* NAVIGATION */}
            <div className="flex justify-between items-center pt-6">
                <Button
                    variant="secondary"
                    onClick={handlePrev}
                    disabled={currentStep === 0}
                    className={currentStep === 0 ? 'opacity-50' : ''}
                >
                    Previous
                </Button>

                {currentStep === quiz.questions.length - 1 ? (
                    <Button onClick={handleSubmit} disabled={submitting} className="bg-green-600 hover:bg-green-700">
                        {submitting ? 'Submitting...' : 'Submit Quiz'}
                    </Button>
                ) : (
                    <Button onClick={handleNext}>
                        Next Question →
                    </Button>
                )}
            </div>
        </div>
    );
};

export default QuizTaker;
