import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { useParams, useNavigate } from 'react-router-dom';
import { getLessonContent, markLessonComplete } from '../../services/student.service';
import { getLessonNotes, createNote, deleteNote } from '../../services/note.service';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import {
    PlayCircleIcon,
    DocumentTextIcon,
    CheckCircleIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    Bars3Icon,
    PencilSquareIcon,
    TrashIcon
} from '@heroicons/react/24/outline';

const LessonViewer = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [lessonData, setLessonData] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [completing, setCompleting] = useState(false);

    // Notes State
    const [activeTab, setActiveTab] = useState('content'); // 'content' or 'notes'
    const [notes, setNotes] = useState([]);
    const [newNote, setNewNote] = useState('');
    const [savingNote, setSavingNote] = useState(false);

    useEffect(() => {
        fetchLesson();
    }, [id]);

    const fetchLesson = async () => {
        setLoading(true);
        try {
            const data = await getLessonContent(id);
            setLessonData(data);

            // Also fetch notes if we have access
            loadNotes(id);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const loadNotes = async (lessonId) => {
        try {
            const data = await getLessonNotes(lessonId);
            setNotes(data);
        } catch (err) {
            console.error("Failed to load notes", err);
        }
    };

    const handleSaveNote = async (e) => {
        e.preventDefault();
        if (!newNote.trim()) return;

        setSavingNote(true);
        try {
            const addedNote = await createNote({
                lessonId: id,
                content: newNote,
                timestamp: 0 // In future, get video player time
            });
            setNotes([addedNote, ...notes]);
            setNewNote('');
            toast.success("Note saved");
        } catch (err) {
            toast.error("Failed to save note");
        } finally {
            setSavingNote(false);
        }
    };

    const handleDeleteNote = async (e, noteId) => {
        e.preventDefault();
        e.stopPropagation(); // Prevent bubbling
        if (!window.confirm("Delete this note?")) return;
        try {
            await deleteNote(noteId);
            setNotes(notes.filter(n => n._id !== noteId));
            toast.success("Note deleted");
        } catch (err) {
            toast.error("Failed to delete note");
        }
    };

    const handleMarkComplete = async () => {
        setCompleting(true);
        try {
            const res = await markLessonComplete(id);
            setLessonData(prev => ({
                ...prev,
                isCompleted: true
            }));
            toast.success("Lesson completed! 🎉");
            // Trigger Topbar refresh
            window.dispatchEvent(new CustomEvent('gamificationUpdated'));
        } catch (error) {
            toast.error("Failed to mark complete");
        } finally {
            setCompleting(false);
        }
    };

    const handleNext = () => {
        if (lessonData?.nextLessonId) {
            navigate(`/student/lessons/${lessonData.nextLessonId}`);
        }
    };

    const handlePrev = () => {
        if (lessonData?.prevLessonId) {
            navigate(`/student/lessons/${lessonData.prevLessonId}`);
        }
    };

    if (loading) return <div className="p-10 text-center">Loading lesson...</div>;
    if (!lessonData) return <div className="p-10 text-center">Lesson not found or access denied.</div>;

    const { lesson, syllabus, isCompleted, prevLessonId, nextLessonId } = lessonData;

    return (
        <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-gray-50">
            {/* Mobile Header for Sidebar Toggle */}
            <div className="md:hidden p-4 bg-white border-b flex items-center justify-between">
                <span className="font-bold truncate">{lesson.title}</span>
                <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 bg-gray-100 rounded">
                    <Bars3Icon className="h-6 w-6" />
                </button>
            </div>

            <div className="flex flex-1 overflow-hidden relative">
                {/* Sidebar / Syllabus */}
                <div className={`
                    absolute inset-y-0 left-0 w-80 bg-white border-r transform transition-transform duration-300 z-10
                    md:relative md:translate-x-0
                    ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
                `}>
                    <div className="p-4 border-b bg-gray-50">
                        <h3 className="font-bold text-gray-700">Course Content</h3>
                    </div>
                    <div className="overflow-y-auto h-full pb-20">
                        {syllabus.map((mod, idx) => (
                            <div key={mod._id} className="border-b last:border-0">
                                <div className="p-3 bg-gray-50 font-semibold text-sm text-gray-600">
                                    Module {idx + 1}: {mod.title}
                                </div>
                                <div>
                                    {mod.lessons.map((l) => {
                                        const isActive = l._id === lesson._id;
                                        return (
                                            <div
                                                key={l._id}
                                                onClick={() => navigate(`/student/lessons/${l._id}`)}
                                                className={`
                                                    p-3 flex items-start gap-3 cursor-pointer hover:bg-gray-50 transition-colors
                                                    ${isActive ? 'bg-primary-50 border-l-4 border-primary-500' : 'border-l-4 border-transparent'}
                                                `}
                                            >
                                                <div className="mt-1">
                                                    {l.type === 'video' ? (
                                                        <PlayCircleIcon className="h-4 w-4 text-gray-400" />
                                                    ) : (
                                                        <DocumentTextIcon className="h-4 w-4 text-gray-400" />
                                                    )}
                                                </div>
                                                <div className="flex-1">
                                                    <p className={`text-sm ${isActive ? 'font-bold text-primary-700' : 'text-gray-700'}`}>
                                                        {l.title}
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-xs text-gray-400">{l.durationMinutes} min</span>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 overflow-y-auto p-4 md:p-8">
                    <div className="max-w-4xl mx-auto space-y-6">
                        {/* Video Player / Content Header */}
                        <div className="bg-black aspect-video rounded-xl shadow-lg flex items-center justify-center relative overflow-hidden group">
                            {lesson.type === 'video' ? (
                                lesson.resourceUrl ? (
                                    <iframe
                                        src={lesson.resourceUrl}
                                        title={lesson.title}
                                        className="w-full h-full"
                                        allowFullScreen
                                    />
                                ) : (
                                    <div className="text-white text-center">
                                        <PlayCircleIcon className="h-16 w-16 mx-auto mb-2 opacity-50" />
                                        <p>Video Placeholder</p>
                                    </div>
                                )
                            ) : lesson.type === 'pdf' ? (
                                lesson.resourceUrl ? (
                                    <iframe
                                        src={lesson.resourceUrl}
                                        title={lesson.title}
                                        className="w-full h-full bg-white"
                                    />
                                ) : (
                                    <div className="text-white text-center p-10">
                                        <DocumentTextIcon className="h-16 w-16 mx-auto mb-2 opacity-50" />
                                        <p className="text-lg font-bold">PDF Placeholder (No URL)</p>
                                    </div>
                                )
                            ) : (
                                <div className="text-white text-center p-10">
                                    <DocumentTextIcon className="h-16 w-16 mx-auto mb-2 opacity-50" />
                                    <p className="text-lg font-bold">Reading Material</p>
                                </div>
                            )}
                        </div>

                        {/* Title & Actions */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <h1 className="text-2xl font-bold text-gray-900">{lesson.title}</h1>
                            <Button
                                variant={isCompleted ? "outline" : "primary"}
                                onClick={!isCompleted ? handleMarkComplete : undefined}
                                disabled={completing || isCompleted}
                                className={isCompleted ? "!text-green-600 !border-green-600 bg-green-50" : ""}
                            >
                                {isCompleted ? (
                                    <>
                                        <CheckCircleIcon className="h-5 w-5 mr-2" />
                                        Completed
                                    </>
                                ) : (
                                    "Mark as Complete"
                                )}
                            </Button>
                        </div>

                        {/* Tabs: Content vs Notes */}
                        <div className="border-b border-gray-200">
                            <nav className="-mb-px flex space-x-8">
                                <button
                                    onClick={() => setActiveTab('content')}
                                    className={`
                                        whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm
                                        ${activeTab === 'content'
                                            ? 'border-primary-500 text-primary-600'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                                    `}
                                >
                                    Description
                                </button>
                                <button
                                    onClick={() => setActiveTab('notes')}
                                    className={`
                                        whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2
                                        ${activeTab === 'notes'
                                            ? 'border-primary-500 text-primary-600'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                                    `}
                                >
                                    <PencilSquareIcon className="h-4 w-4" />
                                    My Notes
                                </button>
                            </nav>
                        </div>

                        {/* Tab Content */}
                        {activeTab === 'content' ? (
                            <Card className="!p-6">
                                <h3 className="font-bold text-gray-900 mb-4">Lesson Notes & Material</h3>
                                <div className="prose max-w-none text-gray-700">
                                    {lesson.type === 'text' ? (
                                        <div dangerouslySetInnerHTML={{ __html: lesson.contentText || "<p>No content content available.</p>" }} />
                                    ) : (
                                        <p>{lesson.contentText || "No additional notes for this lesson."}</p>
                                    )}
                                </div>
                            </Card>
                        ) : (
                            <div className="space-y-6">
                                {/* Note Input */}
                                <Card className="!p-4 bg-yellow-50/50 border-yellow-200">
                                    <form onSubmit={handleSaveNote}>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Add a private note</label>
                                        <textarea
                                            value={newNote}
                                            onChange={(e) => setNewNote(e.target.value)}
                                            className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 min-h-[100px] p-3"
                                            placeholder="Write your thoughts here..."
                                        />
                                        <div className="flex justify-end mt-2">
                                            <Button type="submit" disabled={savingNote || !newNote.trim()} size="sm">
                                                {savingNote ? 'Saving...' : 'Save Note'}
                                            </Button>
                                        </div>
                                    </form>
                                </Card>

                                {/* Notes List */}
                                <div className="space-y-4">
                                    {notes.length === 0 ? (
                                        <p className="text-gray-500 text-center py-8 italic">You haven't taken any notes for this lesson yet.</p>
                                    ) : (
                                        notes.map(note => (
                                            <div key={note._id} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm relative group">
                                                <p className="text-gray-800 whitespace-pre-wrap">{note.content}</p>
                                                <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
                                                    <span>{new Date(note.createdAt).toLocaleString()}</span>
                                                    <button
                                                        onClick={(e) => handleDeleteNote(e, note._id)}
                                                        className="text-red-400 hover:text-red-600 transition-opacity p-1"
                                                        title="Delete note"
                                                    >
                                                        <TrashIcon className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>

            {/* Footer Navigation */}
            <div className="border-t bg-white p-4 flex items-center justify-between z-20">
                <Button
                    variant="outline"
                    onClick={handlePrev}
                    disabled={!prevLessonId}
                    className="!w-auto"
                >
                    <ChevronLeftIcon className="h-4 w-4 mr-2" />
                    Previous
                </Button>

                <Button
                    variant="primary"
                    onClick={handleNext}
                    disabled={!nextLessonId}
                    className="!w-auto"
                >
                    Next
                    <ChevronRightIcon className="h-4 w-4 ml-2" />
                </Button>
            </div>
        </div>
    );
};

export default LessonViewer;
