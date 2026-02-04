// AI Controller using Ollama (local LLM)
// No API key needed - runs locally!

const OLLAMA_API_URL = process.env.OLLAMA_API_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'mistral';

// Helper function to call Ollama API
async function callOllama(prompt, maxTokens = 500) {
    const response = await fetch(`${OLLAMA_API_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: OLLAMA_MODEL,
            prompt: prompt,
            stream: false,
            options: {
                temperature: 0.8,
                num_predict: maxTokens
            }
        })
    });

    if (!response.ok) {
        throw new Error(`Ollama API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.response;
}

// POST /api/trainer/ai/generate-feedback
exports.generateFeedback = async (req, res) => {
    try {
        const { assignmentText, studentAnswer } = req.body;

        if (!studentAnswer || !studentAnswer.trim()) {
            return res.status(400).json({ message: 'Student answer is required' });
        }

        const prompt = `You are a helpful and encouraging teacher. Review this student's assignment and provide constructive feedback.

Assignment: ${assignmentText || 'General assignment'}

Student's Answer:
${studentAnswer}

Provide specific, encouraging feedback (2-3 sentences) highlighting strengths and areas for improvement:`;

        const feedback = await callOllama(prompt, 150);
        res.json({ feedback: feedback.trim() });
    } catch (error) {
        console.error('AI Feedback Error:', error);
        res.status(500).json({
            message: 'Failed to generate feedback. Make sure Ollama is running.',
            error: error.message
        });
    }
};

// POST /api/trainer/ai/generate-quiz
exports.generateQuiz = async (req, res) => {
    try {
        const { topic, numQuestions = 5 } = req.body;

        if (!topic || !topic.trim()) {
            return res.status(400).json({ message: 'Topic is required' });
        }

        const prompt = `You are an expert teacher creating quiz questions.

Task: Generate ${numQuestions} multiple choice questions about "${topic}"

Requirements:
- Each question must have exactly 4 options (A, B, C, D)
- Mark the correct answer
- Make distractors plausible but clearly wrong
- Use clear, concise language
- Cover different aspects of the topic

Format each question EXACTLY like this:
Q: [question text]
A) [option 1]
B) [option 2]
C) [option 3]
D) [option 4]
Correct: [A/B/C/D]

Generate ${numQuestions} questions now:`;

        const generatedText = await callOllama(prompt, 600);
        const questions = parseAndValidateQuestions(generatedText, topic, numQuestions);

        if (questions.length === 0) {
            throw new Error('Failed to parse AI-generated questions. Please try again.');
        }

        res.json({ questions });
    } catch (error) {
        console.error('AI Quiz Generation Error:', error);
        res.status(500).json({
            message: 'Failed to generate quiz questions. Make sure Ollama is running.',
            error: error.message
        });
    }
};

// POST /api/trainer/ai/check-grammar
exports.checkGrammar = async (req, res) => {
    try {
        const { text } = req.body;

        if (!text || !text.trim()) {
            return res.status(400).json({ message: 'Text is required' });
        }

        const analysis = analyzeGrammar(text);
        res.json(analysis);
    } catch (error) {
        console.error('Grammar Check Error:', error);
        res.status(500).json({
            message: 'Failed to check grammar',
            error: error.message
        });
    }
};

// ============ HELPER FUNCTIONS ============

// Parse and validate AI-generated questions
function parseAndValidateQuestions(text, topic, numQuestions) {
    const questions = [];

    try {
        const lines = text.split('\n').map(l => l.trim()).filter(l => l);
        let currentQuestion = null;
        let options = [];
        let correctAnswer = null;

        for (const line of lines) {
            if (line.startsWith('Q:') || line.match(/^\d+\./)) {
                // Save previous question if valid
                if (currentQuestion && options.length === 4 && correctAnswer !== null) {
                    questions.push({
                        question: currentQuestion,
                        type: 'mcq',
                        options: options,
                        correctIndex: correctAnswer
                    });
                }

                // Start new question
                currentQuestion = line.replace(/^(Q:|\d+\.)\s*/, '').trim();
                options = [];
                correctAnswer = null;
            } else if (line.match(/^[A-D]\)/)) {
                const optionText = line.substring(2).trim();
                if (optionText) {
                    options.push(optionText);
                }
            } else if (line.startsWith('Correct:')) {
                const answer = line.replace('Correct:', '').trim().toUpperCase();
                const answerMap = { 'A': 0, 'B': 1, 'C': 2, 'D': 3 };
                correctAnswer = answerMap[answer] ?? 0;
            }
        }

        // Add last question
        if (currentQuestion && options.length === 4 && correctAnswer !== null) {
            questions.push({
                question: currentQuestion,
                type: 'mcq',
                options: options,
                correctIndex: correctAnswer
            });
        }

        // Validation: Remove duplicates
        const uniqueQuestions = [];
        const seenQuestions = new Set();

        for (const q of questions) {
            const qText = q.question.toLowerCase();
            if (!seenQuestions.has(qText) && q.options.length === 4) {
                seenQuestions.add(qText);
                uniqueQuestions.push(q);
            }
        }

        // Return parsed questions
        if (uniqueQuestions.length >= Math.min(3, numQuestions)) {
            return uniqueQuestions.slice(0, numQuestions);
        }
    } catch (error) {
        console.error('Question parsing error:', error);
    }

    // Return empty array if parsing failed
    return [];
}

// Grammar analysis
function analyzeGrammar(text) {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim());
    const words = text.trim().split(/\s+/);

    const hasCapitalization = /^[A-Z]/.test(text.trim());
    const hasPunctuation = /[.!?]$/.test(text.trim());
    const avgWordLength = words.reduce((sum, w) => sum + w.length, 0) / words.length;
    const hasVariedSentences = sentences.length > 1;
    const hasProperSpacing = !/\s{2,}/.test(text);

    let score = 0.4;

    if (hasCapitalization) score += 0.15;
    if (hasPunctuation) score += 0.15;
    if (avgWordLength > 3 && avgWordLength < 9) score += 0.1;
    if (hasVariedSentences) score += 0.1;
    if (hasProperSpacing) score += 0.1;

    const isAcceptable = score >= 0.7;
    const issues = [];

    if (!hasCapitalization) {
        issues.push({
            type: 'capitalization',
            message: 'Start sentences with capital letters',
            confidence: 0.9
        });
    }

    if (!hasPunctuation) {
        issues.push({
            type: 'punctuation',
            message: 'End sentences with proper punctuation',
            confidence: 0.9
        });
    }

    return {
        score: Math.min(score, 1.0),
        isAcceptable,
        issues,
        summary: isAcceptable ? 'Grammar looks good!' : 'Consider reviewing for grammatical correctness'
    };
}

module.exports = exports;
