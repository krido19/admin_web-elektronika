import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import Button from './Button';
import Input from './Input';
import * as XLSX from 'xlsx';
import { Trash2, Plus, X, CheckCircle, BookOpen, ChevronRight, ArrowLeft, Folder, FileText, Layers, Eye, EyeOff, RefreshCw } from 'lucide-react';

const ManageQuestions = () => {
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Navigation State
    const [view, setView] = useState('grades'); // 'grades' | 'subjects' | 'questions'
    const [selectedGrade, setSelectedGrade] = useState(null);
    const [selectedSubject, setSelectedSubject] = useState(null);

    // Excel Import State
    const [importing, setImporting] = useState(false);
    const [importProgress, setImportProgress] = useState('');

    // Form State
    const [formData, setFormData] = useState({
        grade_level: '10',
        subject: '',
        type: 'multiple_choice',
        question_text: '',
        options: ['', '', '', ''],
        correct_answer: '',
        points: 10
    });

    useEffect(() => {
        fetchQuestions();
    }, []);

    const fetchQuestions = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('questions')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) console.error('Error fetching questions:', error);
        else setQuestions(data || []);
        setLoading(false);
    };

    // --- Navigation Helpers ---

    const getSubjectsForGrade = (grade) => {
        const gradeQuestions = questions.filter(q => q.grade_level === grade);
        const subjects = [...new Set(gradeQuestions.map(q => q.subject || 'Umum'))];
        return subjects.sort();
    };

    const getFilteredQuestions = () => {
        return questions.filter(q =>
            q.grade_level === selectedGrade &&
            (q.subject || 'Umum') === selectedSubject &&
            q.question_text !== 'SUBJECT_PLACEHOLDER' // Hide placeholder
        );
    };

    const handleGradeClick = (grade) => {
        setSelectedGrade(grade);
        setView('subjects');
    };

    const handleSubjectClick = (subject) => {
        setSelectedSubject(subject);
        setView('questions');
    };

    const handleBack = () => {
        if (view === 'questions') {
            setView('subjects');
            setSelectedSubject(null);
        } else if (view === 'subjects') {
            setView('grades');
            setSelectedGrade(null);
        }
    };

    const openAddModal = () => {
        // Auto-fill context
        setFormData({
            ...formData,
            grade_level: selectedGrade ? selectedGrade.toString() : '10',
            subject: selectedSubject || '',
            type: 'multiple_choice',
            question_text: '',
            options: ['', '', '', ''],
            correct_answer: '',
            points: 10
        });
        setIsModalOpen(true);
    };

    // --- Form Handlers ---

    const handleOptionChange = (index, value) => {
        const newOptions = [...formData.options];
        newOptions[index] = value;
        setFormData({ ...formData, options: newOptions });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Special handling for creating a new subject (folder)
        if (view === 'subjects') {
            const newSubject = formData.subject;
            if (!newSubject) return;

            setLoading(true);
            try {
                // Insert a placeholder question to "create" the folder
                const { error } = await supabase
                    .from('questions')
                    .insert([{
                        grade_level: parseInt(formData.grade_level),
                        subject: newSubject,
                        type: 'multiple_choice',
                        question_text: 'SUBJECT_PLACEHOLDER', // Special marker
                        points: 0,
                        options: [],
                        correct_answer: '',
                        is_active: false // Hidden from students
                    }]);

                if (error) throw error;

                setSelectedSubject(newSubject);
                setView('questions');
                setIsModalOpen(false);
                alert('✅ Sub materi dibuat! Silakan tambahkan soal.');
                fetchQuestions(); // Refresh to get the placeholder
            } catch (err) {
                alert('❌ Gagal membuat sub materi: ' + err.message);
            } finally {
                setLoading(false);
            }
            return;
        }

        setLoading(true);

        try {
            const payload = {
                grade_level: parseInt(formData.grade_level),
                subject: formData.subject || 'Umum',
                type: formData.type,
                question_text: formData.question_text,
                points: parseInt(formData.points),
                options: formData.type === 'multiple_choice' ? formData.options : [],
                correct_answer: formData.correct_answer
            };

            const { error } = await supabase
                .from('questions')
                .insert([payload]);

            if (error) throw error;

            alert('✅ Soal berhasil ditambahkan!');
            setIsModalOpen(false);
            fetchQuestions();

        } catch (err) {
            alert('❌ Error adding question: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('⚠️ Apakah anda yakin ingin menghapus soal ini?')) return;

        const { error } = await supabase
            .from('questions')
            .delete()
            .eq('id', id);

        if (error) alert('Error deleting: ' + error.message);
        else fetchQuestions();
    };

    // --- Bulk Delete Logic ---
    const [selectedQuestionIds, setSelectedQuestionIds] = useState([]);

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            const allIds = getFilteredQuestions().map(q => q.id);
            setSelectedQuestionIds(allIds);
        } else {
            setSelectedQuestionIds([]);
        }
    };

    const handleSelectQuestion = (id) => {
        setSelectedQuestionIds(prev => {
            if (prev.includes(id)) {
                return prev.filter(qId => qId !== id);
            } else {
                return [...prev, id];
            }
        });
    };

    const handleBulkDelete = async () => {
        if (selectedQuestionIds.length === 0) return;
        if (!confirm(`⚠️ Apakah anda yakin ingin menghapus ${selectedQuestionIds.length} soal yang dipilih?`)) return;

        setLoading(true);
        const { error } = await supabase
            .from('questions')
            .delete()
            .in('id', selectedQuestionIds);

        if (error) {
            alert('Error deleting questions: ' + error.message);
        } else {
            alert(`✅ Berhasil menghapus ${selectedQuestionIds.length} soal.`);
            setSelectedQuestionIds([]);
            fetchQuestions();
        }
        setLoading(false);
    };

    // --- Excel Import/Export Logic ---

    const downloadTemplate = () => {
        const templateData = [
            {
                Pertanyaan: 'Apa ibu kota Indonesia?',
                Opsi_A: 'Jakarta',
                Opsi_B: 'Bandung',
                Opsi_C: 'Surabaya',
                Opsi_D: 'Medan',
                Jawaban_Benar: 'Jakarta',
                Poin: 10,
                Tipe: 'multiple_choice'
            },
            {
                Pertanyaan: 'Jelaskan hukum Ohm!',
                Opsi_A: '',
                Opsi_B: '',
                Opsi_C: '',
                Opsi_D: '',
                Jawaban_Benar: 'V = I x R',
                Poin: 20,
                Tipe: 'essay'
            }
        ];
        const ws = XLSX.utils.json_to_sheet(templateData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Template Soal");
        XLSX.writeFile(wb, `Template_Soal_${selectedSubject || 'Umum'}.xlsx`);
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setImporting(true);
        setImportProgress('Membaca file...');

        const reader = new FileReader();
        reader.onload = async (evt) => {
            try {
                const arrayBuffer = evt.target.result;
                const wb = XLSX.read(arrayBuffer, { type: 'array' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                if (data.length === 0) {
                    alert('❌ File Excel kosong atau format salah.');
                    setImporting(false);
                    return;
                }

                setImportProgress(`Ditemukan ${data.length} soal. Memulai import...`);

                let successCount = 0;
                let failCount = 0;
                let errors = [];

                for (let i = 0; i < data.length; i++) {
                    const row = data[i];

                    // Helper for case-insensitive key lookup
                    const getValue = (obj, keyPart) => {
                        const key = Object.keys(obj).find(k => k.trim().toLowerCase().includes(keyPart.toLowerCase()));
                        return key ? obj[key] : undefined;
                    };

                    const questionText = (row.Pertanyaan || getValue(row, 'tanya') || getValue(row, 'question') || '').trim();
                    const type = (row.Tipe || getValue(row, 'tipe') || getValue(row, 'type') || 'multiple_choice').trim().toLowerCase();
                    const points = parseInt(row.Poin || getValue(row, 'poin') || getValue(row, 'point') || 10);
                    const correctAnswer = (row.Jawaban_Benar || getValue(row, 'kunci') || getValue(row, 'answer') || '').trim();

                    // Options
                    const optA = (row.Opsi_A || getValue(row, 'opsi_a') || getValue(row, 'option_a') || '').trim();
                    const optB = (row.Opsi_B || getValue(row, 'opsi_b') || getValue(row, 'option_b') || '').trim();
                    const optC = (row.Opsi_C || getValue(row, 'opsi_c') || getValue(row, 'option_c') || '').trim();
                    const optD = (row.Opsi_D || getValue(row, 'opsi_d') || getValue(row, 'option_d') || '').trim();

                    if (!questionText) {
                        console.warn(`Skipping row ${i + 1}: Missing question text`);
                        continue;
                    }

                    setImportProgress(`Importing ${i + 1}/${data.length}...`);

                    try {
                        const payload = {
                            grade_level: parseInt(selectedGrade),
                            subject: selectedSubject || 'Umum',
                            type: type === 'essay' ? 'essay' : 'multiple_choice',
                            question_text: questionText,
                            points: points,
                            options: type === 'essay' ? [] : [optA, optB, optC, optD],
                            correct_answer: correctAnswer,
                            is_active: true
                        };

                        const { error } = await supabase
                            .from('questions')
                            .insert([payload]);

                        if (error) throw error;
                        successCount++;

                    } catch (err) {
                        console.error(`Failed to import row ${i + 1}:`, err);
                        errors.push(`Row ${i + 1}: ${err.message}`);
                        failCount++;
                    }

                    // Small delay
                    await new Promise(resolve => setTimeout(resolve, 100));
                }

                let message = `✅ Import Selesai!\nBerhasil: ${successCount}\nGagal: ${failCount}`;
                if (errors.length > 0) {
                    message += `\n\nError Details (First 5):\n${errors.slice(0, 5).join('\n')}`;
                }
                alert(message);
                fetchQuestions();

            } catch (err) {
                console.error('Error parsing Excel:', err);
                alert('❌ Gagal memproses file Excel: ' + err.message);
            } finally {
                setImporting(false);
                setImportProgress('');
                e.target.value = ''; // Reset input
            }
        };
        reader.readAsArrayBuffer(file);
    };

    // --- Render Views ---

    const renderGradesView = () => (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[10, 11, 12].map((grade) => (
                <button
                    key={grade}
                    onClick={() => handleGradeClick(grade)}
                    className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800 transition-all group text-left"
                >
                    <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Layers size={32} />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Kelas {grade}</h3>
                    <p className="text-gray-500 dark:text-gray-400">
                        {questions.filter(q => q.grade_level === grade).length} Soal Tersedia
                    </p>
                </button>
            ))}
        </div>
    );

    const toggleSubjectVisibility = async (e, subject, currentStatus) => {
        e.stopPropagation(); // Prevent entering the folder
        if (!confirm(`Apakah anda yakin ingin ${currentStatus ? 'Menyembunyikan' : 'Menampilkan'} semua soal di mata pelajaran ${subject}?`)) return;

        setLoading(true);
        const { error } = await supabase
            .from('questions')
            .update({ is_active: !currentStatus })
            .eq('grade_level', selectedGrade)
            .eq('subject', subject);

        if (error) {
            alert('Error updating visibility: ' + error.message);
        } else {
            fetchQuestions();
        }
        setLoading(false);
    };

    const renderSubjectsView = () => {
        const subjects = getSubjectsForGrade(selectedGrade);
        return (
            <div>
                {subjects.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 mb-6">
                        <p className="text-gray-500 mb-4">Belum ada mata pelajaran untuk kelas ini.</p>
                        <Button onClick={openAddModal}>
                            <Plus size={18} className="mr-2" />
                            Buat Soal Pertama
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {subjects.map((subject) => {
                            // Check if any question in this subject is active
                            const subjectQuestions = questions.filter(q => q.grade_level === selectedGrade && (q.subject || 'Umum') === subject);
                            // Filter out placeholders for count and active status
                            const realQuestions = subjectQuestions.filter(q => q.question_text !== 'SUBJECT_PLACEHOLDER');

                            const isActive = realQuestions.some(q => q.is_active);
                            const questionCount = realQuestions.length;

                            return (
                                <button
                                    key={subject}
                                    onClick={() => handleSubjectClick(subject)}
                                    className={`p-6 rounded-2xl shadow-sm border transition-all group text-left relative overflow-hidden ${isActive
                                        ? 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 hover:shadow-md hover:border-orange-200 dark:hover:border-orange-800'
                                        : 'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 opacity-75'
                                        }`}
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center group-hover:rotate-3 transition-transform ${isActive
                                            ? 'bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
                                            : 'bg-gray-200 dark:bg-gray-800 text-gray-500'
                                            }`}>
                                            <Folder size={24} />
                                        </div>
                                        <div className="flex gap-2">
                                            <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg text-xs font-bold">
                                                {questionCount} Soal
                                            </span>
                                            <div
                                                onClick={(e) => toggleSubjectVisibility(e, subject, isActive)}
                                                className={`p-1 rounded-lg transition-colors cursor-pointer z-10 ${isActive
                                                    ? 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'
                                                    : 'text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                                                    }`}
                                                title={isActive ? 'Sembunyikan Mata Pelajaran' : 'Tampilkan Mata Pelajaran'}
                                            >
                                                {isActive ? <Eye size={20} /> : <EyeOff size={20} />}
                                            </div>
                                        </div>
                                    </div>
                                    <h3 className={`text-lg font-bold ${isActive ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-500'}`}>
                                        {subject}
                                    </h3>
                                    {!isActive && (
                                        <p className="text-xs text-red-500 mt-1 font-medium flex items-center gap-1">
                                            <EyeOff size={12} /> Tersembunyi
                                        </p>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    };

    const renderQuestionsView = () => {
        const filtered = getFilteredQuestions();
        const allSelected = filtered.length > 0 && selectedQuestionIds.length === filtered.length;

        return (
            <div className="grid gap-4">
                {filtered.length > 0 && (
                    <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 mb-2">
                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={handleSelectAll}
                                className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Pilih Semua ({filtered.length})
                            </span>
                        </div>
                        {selectedQuestionIds.length > 0 && (
                            <Button
                                onClick={handleBulkDelete}
                                className="bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 border-red-200 dark:border-red-800"
                            >
                                <Trash2 size={16} className="mr-2" />
                                Hapus ({selectedQuestionIds.length})
                            </Button>
                        )}
                    </div>
                )}

                {filtered.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700">
                        <p className="text-gray-500">Belum ada soal di folder ini.</p>
                        <Button onClick={openAddModal} className="mt-4">
                            <Plus size={18} className="mr-2" />
                            Tambah Soal
                        </Button>
                    </div>
                ) : (
                    filtered.map((q) => (
                        <div key={q.id} className={`group bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border transition-all ${selectedQuestionIds.includes(q.id) ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-gray-100 dark:border-gray-700 hover:shadow-md'}`}>
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-3">
                                    <input
                                        type="checkbox"
                                        checked={selectedQuestionIds.includes(q.id)}
                                        onChange={() => handleSelectQuestion(q.id)}
                                        className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 mt-1"
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${q.type === 'multiple_choice'
                                            ? 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800'
                                            : 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800'
                                            }`}>
                                            {q.type === 'multiple_choice' ? 'Pilihan Ganda' : 'Essay'}
                                        </span>
                                        <span className="px-2.5 py-1 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-lg text-xs font-bold border border-green-100 dark:border-green-800">
                                            {q.points} Poin
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDelete(q.id)}
                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                    title="Hapus Soal"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>

                            <div className="flex gap-4 pl-8">
                                <div className="flex-shrink-0 mt-1">
                                    <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center text-gray-500 font-bold text-sm">
                                        Q
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <p className="text-gray-900 dark:text-white font-medium text-lg mb-4 leading-relaxed">
                                        {q.question_text}
                                    </p>

                                    {q.type === 'multiple_choice' && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {q.options.map((opt, i) => (
                                                <div
                                                    key={i}
                                                    className={`p-3 rounded-xl text-sm flex items-center gap-3 border ${opt === q.correct_answer
                                                        ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300'
                                                        : 'bg-gray-50 border-gray-100 text-gray-600 dark:bg-gray-700/50 dark:border-gray-700 dark:text-gray-400'
                                                        }`}
                                                >
                                                    <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${opt === q.correct_answer
                                                        ? 'bg-green-200 text-green-800 dark:bg-green-800 dark:text-green-200'
                                                        : 'bg-white dark:bg-gray-600 shadow-sm'
                                                        }`}>
                                                        {String.fromCharCode(65 + i)}
                                                    </span>
                                                    {opt}
                                                    {opt === q.correct_answer && <CheckCircle size={16} className="ml-auto text-green-600" />}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {q.type === 'essay' && (
                                        <div className="mt-2 p-3 bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-100 dark:border-yellow-900/30 rounded-xl text-sm text-yellow-800 dark:text-yellow-200">
                                            <span className="font-bold mr-2">Kunci Jawaban:</span>
                                            {q.correct_answer || '-'}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header & Breadcrumbs */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                <div>
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-1">
                        <span className={view === 'grades' ? 'text-indigo-600 font-bold' : ''}>Bank Soal</span>
                        {view !== 'grades' && <ChevronRight size={16} />}
                        {view !== 'grades' && (
                            <span className={view === 'subjects' ? 'text-indigo-600 font-bold' : ''}>Kelas {selectedGrade}</span>
                        )}
                        {view === 'questions' && <ChevronRight size={16} />}
                        {view === 'questions' && (
                            <span className="text-indigo-600 font-bold">{selectedSubject}</span>
                        )}
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        {view !== 'grades' && (
                            <button onClick={handleBack} className="mr-2 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg transition-colors">
                                <ArrowLeft size={20} />
                            </button>
                        )}
                        {view === 'grades' && 'Pilih Kelas'}
                        {view === 'subjects' && `Mata Pelajaran Kelas ${selectedGrade}`}
                        {view === 'questions' && `Soal ${selectedSubject}`}
                    </h2>
                </div>

                <div className="flex gap-2">
                    {view === 'questions' && (
                        <>
                            <div className="relative">
                                <input
                                    type="file"
                                    accept=".xlsx, .xls"
                                    onChange={handleFileUpload}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    disabled={importing}
                                />
                                <Button disabled={importing} variant="secondary" className="flex items-center gap-2">
                                    {importing ? <RefreshCw className="animate-spin" size={18} /> : <FileText size={18} />}
                                    {importing ? 'Importing...' : 'Import Excel'}
                                </Button>
                            </div>
                            <Button onClick={downloadTemplate} variant="outline" className="flex items-center gap-2" title="Download Template Excel">
                                <FileText size={18} /> Template
                            </Button>
                        </>
                    )}
                    {view === 'subjects' && (
                        <Button onClick={openAddModal} className="flex items-center justify-center gap-2">
                            <Plus size={18} />
                            Tambah Sub Materi
                        </Button>
                    )}
                    {view === 'questions' && (
                        <Button onClick={openAddModal} className="flex items-center justify-center gap-2">
                            <Plus size={18} />
                            Tambah Soal
                        </Button>
                    )}
                </div>
            </div>

            {importProgress && (
                <div className="text-xs text-indigo-600 font-medium animate-pulse px-4">
                    {importProgress}
                </div>
            )}

            {/* Main Content Area */}
            {view === 'grades' && renderGradesView()}
            {view === 'subjects' && renderSubjectsView()}
            {view === 'questions' && renderQuestionsView()}

            {/* Add Question Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center sticky top-0 bg-white dark:bg-gray-800 z-10">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <Plus className="text-indigo-600" />
                                {view === 'subjects' ? 'Buat Sub Materi Baru' : 'Tambah Soal Baru'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-6">
                            {/* Settings Row */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                                        {view === 'subjects' ? 'Nama Sub Materi Baru' : 'Mata Pelajaran'}
                                    </label>
                                    <Input
                                        value={formData.subject}
                                        onChange={e => setFormData({ ...formData, subject: e.target.value })}
                                        placeholder="Contoh: Matematika, Fisika"
                                        required
                                        disabled={view === 'questions'}
                                        className={`bg-gray-50 dark:bg-gray-900 ${view === 'questions' ? 'opacity-75 cursor-not-allowed' : ''}`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Kelas</label>
                                    <select
                                        value={formData.grade_level}
                                        onChange={e => setFormData({ ...formData, grade_level: e.target.value })}
                                        className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="10">Kelas 10</option>
                                        <option value="11">Kelas 11</option>
                                        <option value="12">Kelas 12</option>
                                    </select>
                                </div>
                            </div>

                            {view !== 'subjects' && (
                                <>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Tipe Soal</label>
                                            <select
                                                value={formData.type}
                                                onChange={e => setFormData({ ...formData, type: e.target.value })}
                                                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                                            >
                                                <option value="multiple_choice">Pilihan Ganda</option>
                                                <option value="essay">Essay</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Poin</label>
                                            <Input
                                                type="number"
                                                value={formData.points}
                                                onChange={e => setFormData({ ...formData, points: e.target.value })}
                                                required
                                                className="bg-gray-50 dark:bg-gray-900"
                                            />
                                        </div>
                                    </div>

                                    {/* Question Text */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Pertanyaan</label>
                                        <textarea
                                            required
                                            value={formData.question_text}
                                            onChange={e => setFormData({ ...formData, question_text: e.target.value })}
                                            className="w-full p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white h-32 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                                            placeholder="Tulis pertanyaan lengkap disini..."
                                        />
                                    </div>

                                    {/* Options Section */}
                                    {formData.type === 'multiple_choice' && (
                                        <div className="space-y-4 bg-gray-50 dark:bg-gray-900/50 p-5 rounded-xl border border-gray-100 dark:border-gray-700">
                                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Pilihan Jawaban</label>
                                            <div className="grid grid-cols-1 gap-3">
                                                {formData.options.map((opt, idx) => (
                                                    <div key={idx} className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 flex items-center justify-center font-bold text-gray-500 shadow-sm">
                                                            {String.fromCharCode(65 + idx)}
                                                        </div>
                                                        <Input
                                                            value={opt}
                                                            onChange={e => handleOptionChange(idx, e.target.value)}
                                                            placeholder={`Jawaban Pilihan ${String.fromCharCode(65 + idx)}`}
                                                            required
                                                            className="flex-1 bg-white dark:bg-gray-800"
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Correct Answer */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Kunci Jawaban</label>
                                        {formData.type === 'multiple_choice' ? (
                                            <select
                                                required
                                                value={formData.correct_answer}
                                                onChange={e => setFormData({ ...formData, correct_answer: e.target.value })}
                                                className="w-full p-3 rounded-xl border-2 border-green-100 dark:border-green-900 bg-green-50 dark:bg-green-900/20 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-green-500"
                                            >
                                                <option value="">-- Pilih Jawaban Benar --</option>
                                                {formData.options.map((opt, idx) => (
                                                    opt && <option key={idx} value={opt}>
                                                        {String.fromCharCode(65 + idx)}. {opt}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            <Input
                                                value={formData.correct_answer}
                                                onChange={e => setFormData({ ...formData, correct_answer: e.target.value })}
                                                placeholder="Jawaban Essay (Optional)"
                                                className="border-green-200 focus:ring-green-500"
                                            />
                                        )}
                                    </div>
                                </>
                            )}

                            <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex gap-3">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1"
                                >
                                    Batal
                                </Button>
                                <Button type="submit" disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white">
                                    {view === 'subjects' ? 'Buat & Lanjut' : (loading ? 'Menyimpan...' : 'Simpan Soal')}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ManageQuestions;
