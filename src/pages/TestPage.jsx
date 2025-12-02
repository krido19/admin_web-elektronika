import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabase';

const TestPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [answers, setAnswers] = useState({});
    const [showResults, setShowResults] = useState(false);
    const [score, setScore] = useState(0);
    const [submitting, setSubmitting] = useState(false);

    const [searchParams] = useSearchParams();
    const subjectParam = searchParams.get('subject');
    const gradeParam = searchParams.get('grade');

    // Use URL params if available, otherwise fallback to state (for testing/direct access)
    const [selectedGrade, setSelectedGrade] = useState(gradeParam ? parseInt(gradeParam) : 10);
    const [gradeConfirmed, setGradeConfirmed] = useState(!!gradeParam);

    useEffect(() => {
        if (gradeConfirmed) {
            fetchQuestions();
        }
    }, [gradeConfirmed, selectedGrade, subjectParam]);

    const fetchQuestions = async () => {
        setLoading(true);
        try {
            let query = supabase
                .from('questions')
                .select('*')
                .eq('grade_level', selectedGrade)
                .eq('is_active', true)
                .neq('question_text', 'SUBJECT_PLACEHOLDER'); // Exclude placeholders

            if (subjectParam) {
                query = query.eq('subject', subjectParam);
            }

            const { data, error } = await query;

            if (error) throw error;
            setQuestions(data || []);
        } catch (err) {
            console.error('Error fetching questions:', err);
            setError('Gagal memuat soal. Pastikan koneksi internet lancar.');
        } finally {
            setLoading(false);
        }
    };

    const handleAnswerChange = (questionId, value) => {
        setAnswers(prev => ({
            ...prev,
            [questionId]: value
        }));
    };

    const handleSubmit = async () => {
        setSubmitting(true);
        let calculatedScore = 0;

        questions.forEach(q => {
            if (q.type === 'multiple_choice' && answers[q.id] === q.correct_answer) {
                calculatedScore += q.points;
            }
        });

        setScore(calculatedScore);

        try {
            const { error } = await supabase
                .from('test_results')
                .insert({
                    user_id: user.id,
                    grade_level: selectedGrade,
                    score: calculatedScore,
                    answers: answers
                });

            if (error) throw error;
            setShowResults(true);
        } catch (err) {
            console.error('Error saving results:', err);
            alert('Gagal menyimpan hasil tes. Silakan coba lagi.');
        } finally {
            setSubmitting(false);
        }
    };

    if (!gradeConfirmed) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8 flex flex-col items-center justify-center">
                <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8">
                    <h1 className="text-3xl font-bold text-center mb-8 text-gray-800 dark:text-white">
                        Pilih Kelas
                    </h1>
                    <div className="grid gap-4">
                        {[10, 11, 12].map((grade) => (
                            <button
                                key={grade}
                                onClick={() => {
                                    setSelectedGrade(grade);
                                    setGradeConfirmed(true);
                                }}
                                className="w-full py-4 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xl font-semibold transition-colors shadow-md"
                            >
                                Kelas {grade}
                            </button>
                        ))}
                    </div>
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="mt-8 w-full py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white transition-colors"
                    >
                        ← Kembali ke Dashboard
                    </button>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center dark:bg-gray-900 text-red-500">
                {error}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-8">
            <div className="max-w-3xl mx-auto">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
                        Tes {subjectParam || 'Elektronika'} - Kelas {selectedGrade}
                    </h1>
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="text-gray-600 hover:text-gray-800 dark:text-gray-400 w-full md:w-auto text-left md:text-right"
                    >
                        Batal
                    </button>
                </div>

                {showResults ? (
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 text-center animate-fade-in">
                        <h2 className="text-3xl font-bold mb-4 text-gray-800 dark:text-white">Hasil Tes</h2>
                        <div className="text-6xl font-bold text-indigo-600 mb-6">
                            {score}
                        </div>
                        <p className="text-gray-600 dark:text-gray-300 mb-8">
                            Jawaban anda telah disimpan.
                        </p>
                        <button
                            onClick={() => navigate('/dashboard')}
                            className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold"
                        >
                            Kembali ke Dashboard
                        </button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {questions.length === 0 ? (
                            <div className="text-center py-12 text-gray-500">
                                Belum ada soal untuk kelas ini.
                            </div>
                        ) : (
                            questions.map((q, index) => (
                                <div key={q.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
                                    <div className="flex items-start gap-4 mb-4">
                                        <span className="flex-shrink-0 w-8 h-8 bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 rounded-full flex items-center justify-center font-bold">
                                            {index + 1}
                                        </span>
                                        <div className="flex-grow">
                                            <p className="text-lg text-gray-800 dark:text-white font-medium mb-4">
                                                {q.question_text}
                                            </p>

                                            {q.type === 'multiple_choice' ? (
                                                <div className="space-y-3">
                                                    {q.options.map((option) => (
                                                        <label
                                                            key={option}
                                                            className={`flex items-center p-3 rounded-lg border-2 cursor-pointer transition-all ${answers[q.id] === option
                                                                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30'
                                                                : 'border-gray-200 dark:border-gray-700 hover:border-indigo-200'
                                                                }`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name={q.id}
                                                                value={option}
                                                                checked={answers[q.id] === option}
                                                                onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                                                                className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                                                            />
                                                            <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            ) : (
                                                <textarea
                                                    rows="4"
                                                    className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                                    placeholder="Tulis jawaban anda disini..."
                                                    value={answers[q.id] || ''}
                                                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                                                />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}

                        {questions.length > 0 && (
                            <div className="flex justify-end pt-6">
                                <button
                                    onClick={handleSubmit}
                                    disabled={submitting}
                                    className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-bold shadow-lg transform hover:-translate-y-0.5 disabled:opacity-50"
                                >
                                    {submitting ? 'Menyimpan...' : 'Kirim Jawaban'}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default TestPage;
