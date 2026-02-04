import api from "../api/axios";

// AI Feedback Generator
export const generateFeedback = async (assignmentText, studentAnswer) => {
    const res = await api.post('/trainer/ai/generate-feedback', {
        assignmentText,
        studentAnswer
    });
    return res.data;
};

// Quiz Question Generator
export const generateQuiz = async (topic, numQuestions = 5) => {
    const res = await api.post('/trainer/ai/generate-quiz', {
        topic,
        numQuestions
    });
    return res.data;
};

// Grammar Checker
export const checkGrammar = async (text) => {
    const res = await api.post('/trainer/ai/check-grammar', {
        text
    });
    return res.data;
};
