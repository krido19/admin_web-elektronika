import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dummyQuestions } from '../data/dummy_questions';

const TestDemo = () => {
    const navigate = useNavigate();
    const [selectedGrade, setSelectedGrade] = useState(null);
    const [answers, setAnswers] = useState({});
    const [showResults, setShowResults] = useState(false);
    const [score, setScore] = useState(0);

    const handleGradeSelect = (grade) => {
        setSelectedGrade(grade);
        setAnswers({});
        setShowResults(false);
        setScore(0);
    };

    const handleAnswerChange = (questionId, value) => {
        setAnswers(prev => ({
            ...prev,
            [questionId]: value
        }));
    };

    const handleSubmit = () => {
        let calculatedScore = 0;
        const questions = dummyQuestions[selectedGrade];

        questions.forEach(q => {
            if (q.type === 'multiple_choice' && answers[q.id] === q.correctAnswer) {
                calculatedScore += q.points;
            }
        });

        setScore(calculatedScore);
        setShowResults(true);
    };

    if (!selectedGrade) {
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
                                onClick={() => handleGradeSelect(grade)}
                                className="w-full py-4 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xl font-semibold transition-colors shadow-md"
                            >
                                Kelas {grade}
                            </button>
                        ))}
                    </div>
                    <button
                        onClick={() => navigate('/login')}
                        className="mt-8 w-full py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white transition-colors"
                    >
                        ← Kembali ke Login
                    </button>
                </div>
            </div>
        );
    }

    const questions = dummyQuestions[selectedGrade];

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-8">
            <div className="max-w-3xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
                        Tes Elektronika - Kelas {selectedGrade}
                    </h1>
                    <button
                        onClick={() => setSelectedGrade(null)}
                        className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400"
                    >
                        Ganti Kelas
                    </button>
                </div>

                {showResults ? (
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 text-center animate-fade-in">
                        <h2 className="text-3xl font-bold mb-4 text-gray-800 dark:text-white">Hasil Tes</h2>
                        <div className="text-6xl font-bold text-indigo-600 mb-6">
                            {score}
                        </div>
                        <p className="text-gray-600 dark:text-gray-300 mb-8">
                            Nilai dihitung dari soal pilihan ganda saja. Soal essay perlu diperiksa manual oleh guru.
                        </p>
                        <button
                            onClick={() => setSelectedGrade(null)}
                            className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold"
                        >
                            Coba Lagi
                        </button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {questions.map((q, index) => (
                            <div key={q.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
                                <div className="flex items-start gap-4 mb-4">
                                    <span className="flex-shrink-0 w-8 h-8 bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 rounded-full flex items-center justify-center font-bold">
                                        {index + 1}
                                    </span>
                                    <div className="flex-grow">
                                        <p className="text-lg text-gray-800 dark:text-white font-medium mb-4">
                                            {q.question}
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
                        ))}

                        <div className="flex justify-end pt-6">
                            <button
                                onClick={handleSubmit}
                                className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-bold shadow-lg transform hover:-translate-y-0.5"
                            >
                                Kirim Jawaban
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TestDemo;
