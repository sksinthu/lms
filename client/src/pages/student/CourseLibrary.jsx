import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { getAllCourses } from '../../services/student.service';

const CourseLibrary = () => {
    const navigate = useNavigate();
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    // Debounced Search Effect
    useEffect(() => {
        const timer = setTimeout(() => {
            loadCourses(search);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]); // Re-run when search changes

    async function loadCourses(query = "") {
        setLoading(true);
        try {
            const data = await getAllCourses(query);
            setCourses(data);
        } catch (error) {
            console.error("Failed to load courses", error);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Course Library</h1>
                    <p className="text-gray-500 mt-1">Explore and enroll in new courses</p>
                </div>
                <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder="Search courses..."
                        className="px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && loadCourses(search)}
                    />
                    <Button className="!w-auto" onClick={() => loadCourses(search)}>Search</Button>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-12 text-gray-500">Loading courses...</div>
            ) : courses.length === 0 ? (
                <div className="text-center py-12 text-gray-500">No courses available yet. Check back later!</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {courses.map((course) => (
                        <Card key={course._id} className="!max-w-full hover:shadow-xl transition-shadow cursor-pointer flex flex-col h-full">
                            <div className="h-48 bg-primary-100 rounded-lg mb-4 flex items-center justify-center relative overflow-hidden group">
                                <div className="absolute inset-0 bg-primary-600 opacity-0 group-hover:opacity-10 transition-opacity" />
                                <span className="text-4xl">🎓</span>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-start mb-2">
                                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${course.level === 'beginner' ? 'bg-green-100 text-green-700' :
                                        course.level === 'intermediate' ? 'bg-yellow-100 text-yellow-700' :
                                            'bg-red-100 text-red-700'
                                        }`}>
                                        {course.level?.charAt(0).toUpperCase() + course.level?.slice(1)}
                                    </span>
                                    <span className="text-xs text-gray-500">${course.price}</span>
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 mb-1">{course.title}</h3>
                                <p className="text-gray-500 text-sm mb-4 line-clamp-2">{course.description || "No description available."}</p>
                            </div>
                            <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
                                <span className="text-sm text-gray-500 capitalize">{course.category}</span>
                                <button
                                    onClick={() => navigate(`/student/course-details?id=${course._id}`)}
                                    className="text-primary-600 font-bold text-sm hover:underline"
                                >
                                    View Details →
                                </button>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CourseLibrary;
