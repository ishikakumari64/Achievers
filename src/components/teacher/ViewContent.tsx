import React, { useState, useEffect } from 'react';
import { BookOpen, FileQuestion, Search, Filter, Eye, Edit, Trash2, Calendar, User, BarChart3, Play, FileText, XCircle } from 'lucide-react';
import { collection, getDocs, query, where, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';

interface Lecture {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  subject: string;
  teacherName: string;
  batchName: string;
  createdAt: any;
}

interface Quiz {
  id: string;
  title: string;
  description: string;
  subject: string;
  teacherName: string;
  batchName: string;
  timeLimit: number;
  attemptLimit: number;
  questions: any[];
  createdAt: any;
}

// Add Note interface
interface Note {
  id: string;
  title: string;
  description: string;
  pdfUrl: string;
  embedUrl: string; // Added embedUrl
  subject: string;
  teacherName: string;
  batchName: string;
  createdAt: any;
}

interface QuizAttempt {
  id: string;
  quizId: string;
  studentId: string;
  studentName: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  completedAt: any;
}

const ViewContent: React.FC = () => {
  const { userData } = useAuth();
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'lectures' | 'quizzes' | 'notes'>('lectures');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [editNote, setEditNote] = useState<Note | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');

  const [editLecture, setEditLecture] = useState<Lecture | null>(null);
  const [editLectureTitle, setEditLectureTitle] = useState('');
  const [editLectureDescription, setEditLectureDescription] = useState('');
  const [editLectureVideoUrl, setEditLectureVideoUrl] = useState('');
  const [editLectureLoading, setEditLectureLoading] = useState(false);
  const [editLectureError, setEditLectureError] = useState('');

  const [editQuiz, setEditQuiz] = useState<Quiz | null>(null);
  const [editQuizTitle, setEditQuizTitle] = useState('');
  const [editQuizDescription, setEditQuizDescription] = useState('');
  const [editQuizTimeLimit, setEditQuizTimeLimit] = useState(30);
  const [editQuizAttemptLimit, setEditQuizAttemptLimit] = useState(3);
  const [editQuizLoading, setEditQuizLoading] = useState(false);
  const [editQuizError, setEditQuizError] = useState('');

  const [resultsModalQuiz, setResultsModalQuiz] = useState<Quiz | null>(null);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [resultsLoading, setResultsLoading] = useState(false);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        // Fetch lectures
        const lecturesQuery = query(
          collection(db, 'lectures'),
          where('teacherId', '==', userData?.uid)
        );
        const lecturesSnapshot = await getDocs(lecturesQuery);
        const lecturesData = lecturesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Lecture[];

        // Fetch quizzes
        const quizzesQuery = query(
          collection(db, 'quizzes'),
          where('teacherId', '==', userData?.uid)
        );
        const quizzesSnapshot = await getDocs(quizzesQuery);
        const quizzesData = quizzesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Quiz[];

        // Fetch notes
        const notesQuery = query(
          collection(db, 'notes'),
          where('teacherId', '==', userData?.uid)
        );
        const notesSnapshot = await getDocs(notesQuery);
        const notesData = notesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Note[];

        setLectures(lecturesData);
        setQuizzes(quizzesData);
        setNotes(notesData);

        // Extract unique subjects
        const allSubjects = [
          ...lecturesData.map(lecture => lecture.subject),
          ...quizzesData.map(quiz => quiz.subject),
          ...notesData.map(note => note.subject)
        ];
        const uniqueSubjects = [...new Set(allSubjects)];
        setSubjects(uniqueSubjects);
      } catch (error) {
        console.error('Error fetching content:', error);
      } finally {
        setLoading(false);
      }
    };

    if (userData?.uid) {
      fetchContent();
    }
  }, [userData?.uid]);

  const handleDeleteLecture = async (lectureId: string) => {
    if (window.confirm('Are you sure you want to delete this lecture?')) {
      try {
        await deleteDoc(doc(db, 'lectures', lectureId));
        setLectures(lectures.filter(lecture => lecture.id !== lectureId));
      } catch (error) {
        console.error('Error deleting lecture:', error);
      }
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (window.confirm('Are you sure you want to delete this quiz?')) {
      try {
        await deleteDoc(doc(db, 'quizzes', quizId));
        setQuizzes(quizzes.filter(quiz => quiz.id !== quizId));
      } catch (error) {
        console.error('Error deleting quiz:', error);
      }
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (window.confirm('Are you sure you want to delete this note/assignment?')) {
      try {
        await deleteDoc(doc(db, 'notes', noteId));
        setNotes(notes.filter(note => note.id !== noteId));
      } catch (error) {
        console.error('Error deleting note:', error);
      }
    }
  };

  const openEditNote = (note: Note) => {
    setEditNote(note);
    setEditTitle(note.title);
    setEditDescription(note.description);
    setEditError('');
  };

  const handleEditNote = async () => {
    if (!editNote) return;
    setEditLoading(true);
    setEditError('');
    try {
      await updateDoc(doc(db, 'notes', editNote.id), {
        title: editTitle,
        description: editDescription
      });
      setNotes(notes.map(n => n.id === editNote.id ? { ...n, title: editTitle, description: editDescription } : n));
      setEditNote(null);
    } catch (error) {
      setEditError('Failed to update note.');
      console.error('Error updating note:', error);
    } finally {
      setEditLoading(false);
    }
  };

  const openEditLecture = (lecture: Lecture) => {
    setEditLecture(lecture);
    setEditLectureTitle(lecture.title);
    setEditLectureDescription(lecture.description);
    setEditLectureVideoUrl(lecture.videoUrl);
    setEditLectureError('');
  };

  const handleEditLecture = async () => {
    if (!editLecture) return;
    setEditLectureLoading(true);
    setEditLectureError('');
    try {
      await updateDoc(doc(db, 'lectures', editLecture.id), {
        title: editLectureTitle,
        description: editLectureDescription,
        videoUrl: editLectureVideoUrl
      });
      setLectures(lectures.map(l => l.id === editLecture.id ? { ...l, title: editLectureTitle, description: editLectureDescription, videoUrl: editLectureVideoUrl } : l));
      setEditLecture(null);
    } catch (error) {
      setEditLectureError('Failed to update lecture.');
      console.error('Error updating lecture:', error);
    } finally {
      setEditLectureLoading(false);
    }
  };

  const openEditQuiz = (quiz: Quiz) => {
    setEditQuiz(quiz);
    setEditQuizTitle(quiz.title);
    setEditQuizDescription(quiz.description);
    setEditQuizTimeLimit(quiz.timeLimit);
    setEditQuizAttemptLimit(quiz.attemptLimit);
    setEditQuizError('');
  };

  const handleEditQuiz = async () => {
    if (!editQuiz) return;
    setEditQuizLoading(true);
    setEditQuizError('');
    try {
      await updateDoc(doc(db, 'quizzes', editQuiz.id), {
        title: editQuizTitle,
        description: editQuizDescription,
        timeLimit: editQuizTimeLimit,
        attemptLimit: editQuizAttemptLimit
      });
      setQuizzes(quizzes.map(q => q.id === editQuiz.id ? { ...q, title: editQuizTitle, description: editQuizDescription, timeLimit: editQuizTimeLimit, attemptLimit: editQuizAttemptLimit } : q));
      setEditQuiz(null);
    } catch (error) {
      setEditQuizError('Failed to update quiz.');
      console.error('Error updating quiz:', error);
    } finally {
      setEditQuizLoading(false);
    }
  };

  const openResultsModal = async (quiz: Quiz) => {
    setResultsModalQuiz(quiz);
    setResultsLoading(true);
    try {
      const attemptsQuery = query(
        collection(db, 'quizAttempts'),
        where('quizId', '==', quiz.id)
      );
      const snapshot = await getDocs(attemptsQuery);
      const attemptsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as QuizAttempt[];
      // Sort by score descending
      attemptsData.sort((a, b) => b.score - a.score);
      setQuizAttempts(attemptsData);
    } catch (error) {
      setQuizAttempts([]);
    } finally {
      setResultsLoading(false);
    }
  };

  const filteredLectures = lectures.filter(lecture => {
    const matchesSearch = lecture.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lecture.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lecture.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = selectedSubject === '' || lecture.subject === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  const filteredQuizzes = quizzes.filter(quiz => {
    const matchesSearch = quiz.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quiz.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quiz.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = selectedSubject === '' || quiz.subject === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  const filteredNotes = notes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         note.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         note.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = selectedSubject === '' || note.subject === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  const formatDate = (timestamp: any) => {
    if (timestamp?.toDate) {
      return timestamp.toDate().toLocaleDateString();
    }
    return 'Unknown date';
  };

  const extractVideoId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
              <Eye className="w-6 h-6 mr-3 text-green-600" />
              My Content
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage your uploaded lectures, quizzes, and notes/assignments
            </p>
          </div>
          <div className="hidden md:block">
            <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-blue-500 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 rounded-xl p-1">
          <button
            onClick={() => setActiveTab('lectures')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'lectures'
                ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4 inline mr-2" />
            Lectures ({lectures.length})
          </button>
          <button
            onClick={() => setActiveTab('quizzes')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'quizzes'
                ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <FileQuestion className="w-4 h-4 inline mr-2" />
            Quizzes ({quizzes.length})
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'notes'
                ? 'bg-white dark:bg-gray-600 text-green-600 dark:text-green-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4 inline mr-2" />
            Notes/Assignments ({notes.length})
          </button>
        </div>

        {/* Search and Filter */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search content..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors appearance-none"
            >
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject} value={subject}>{subject}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      {activeTab === 'lectures' ? (
        filteredLectures.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Lectures Found</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {searchTerm || selectedSubject 
                ? 'Try adjusting your search or filter criteria.'
                : 'You haven\'t uploaded any lectures yet.'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLectures.map((lecture) => (
              <div
                key={lecture.id}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-200"
              >
                {/* Video Thumbnail */}
                <div className="relative h-48 bg-gray-100 dark:bg-gray-700">
                  {lecture.videoUrl ? (
                    <img
                      src={`https://img.youtube.com/vi/${extractVideoId(lecture.videoUrl)}/maxresdefault.jpg`}
                      alt={lecture.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = `https://img.youtube.com/vi/${extractVideoId(lecture.videoUrl)}/hqdefault.jpg`;
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen className="w-12 h-12 text-gray-400" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black bg-opacity-20 flex items-center justify-center">
                    <div className="w-12 h-12 bg-white bg-opacity-90 rounded-full flex items-center justify-center">
                      <Play className="w-6 h-6 text-gray-900 ml-1" />
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-1 line-clamp-2">
                        {lecture.title}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                        {lecture.description}
                      </p>
                    </div>
                  </div>

                  {/* Meta Information */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2" />
                      {formatDate(lecture.createdAt)}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <User className="w-4 h-4 mr-2" />
                      {lecture.batchName}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                      {lecture.subject}
                    </span>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => window.open(lecture.videoUrl, '_blank')}
                        className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                        title="View"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEditLecture(lecture)}
                        className="p-2 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteLecture(lecture.id)}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'quizzes' ? (
        filteredQuizzes.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileQuestion className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Quizzes Found</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {searchTerm || selectedSubject 
                ? 'Try adjusting your search or filter criteria.'
                : 'You haven\'t created any quizzes yet.'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredQuizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-200"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-2">
                        {quiz.title}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        {quiz.description}
                      </p>
                    </div>
                  </div>

                  {/* Quiz Info */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2" />
                      {formatDate(quiz.createdAt)}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <User className="w-4 h-4 mr-2" />
                      {quiz.batchName}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <BarChart3 className="w-4 h-4 mr-2" />
                      {quiz.questions.length} questions • {quiz.timeLimit} min
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300">
                      {quiz.subject}
                    </span>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => openResultsModal(quiz)}
                        className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                        title="View Results"
                      >
                        <BarChart3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEditQuiz(quiz)}
                        className="p-2 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteQuiz(quiz.id)}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        // Notes/Assignments Tab
        filteredNotes.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Notes/Assignments Found</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {searchTerm || selectedSubject 
                ? 'Try adjusting your search or filter criteria.'
                : 'You haven\'t uploaded any notes or assignments yet.'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredNotes.map((note) => (
              <div
                key={note.id}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-200"
              >
                {/* PDF Thumbnail/Preview */}
                <div className="relative h-48 bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                  <FileText className="w-12 h-12 text-gray-400" />
                  <button
                    className="absolute bottom-2 right-2 px-3 py-1 bg-blue-600 text-white text-xs rounded-lg shadow hover:bg-blue-700"
                    onClick={() => setPdfPreviewUrl(note.embedUrl)}
                  >
                    Open
                  </button>
                </div>
                {/* Content */}
                <div className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-1 line-clamp-2">
                        {note.title}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                        {note.description}
                      </p>
                    </div>
                  </div>
                  {/* Meta Information */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2" />
                      {formatDate(note.createdAt)}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <User className="w-4 h-4 mr-2" />
                      {note.batchName}
                    </div>
                  </div>
                  {/* Actions */}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                      {note.subject}
                    </span>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => openEditNote(note)}
                        className="p-2 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* PDF Preview Modal */}
      {pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-6 max-w-3xl w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-600 dark:text-gray-300 hover:text-red-600"
              onClick={() => setPdfPreviewUrl(null)}
            >
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-lg font-semibold mb-4">PDF Preview</h2>
            <div className="w-full h-[70vh]">
              <iframe
                src={pdfPreviewUrl}
                title="PDF Preview"
                className="w-full h-full rounded-xl border border-gray-200 dark:border-gray-700"
                frameBorder="0"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {/* Edit Note Modal */}
      {editNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-6 max-w-lg w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-600 dark:text-gray-300 hover:text-red-600"
              onClick={() => setEditNote(null)}
            >
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-lg font-semibold mb-4">Edit Note/Assignment</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <textarea
                  value={editDescription}
                  onChange={e => setEditDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              {editError && <div className="text-red-600 text-sm">{editError}</div>}
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setEditNote(null)}
                  className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600"
                  type="button"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEditNote}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  disabled={editLoading}
                  type="button"
                >
                  {editLoading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Lecture Modal */}
      {editLecture && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-6 max-w-lg w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-600 dark:text-gray-300 hover:text-red-600"
              onClick={() => setEditLecture(null)}
            >
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-lg font-semibold mb-4">Edit Lecture</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Title</label>
                <input
                  type="text"
                  value={editLectureTitle}
                  onChange={e => setEditLectureTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <textarea
                  value={editLectureDescription}
                  onChange={e => setEditLectureDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">YouTube Video URL</label>
                <input
                  type="url"
                  value={editLectureVideoUrl}
                  onChange={e => setEditLectureVideoUrl(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              {editLectureError && <div className="text-red-600 text-sm">{editLectureError}</div>}
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setEditLecture(null)}
                  className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600"
                  type="button"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEditLecture}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  disabled={editLectureLoading}
                  type="button"
                >
                  {editLectureLoading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Quiz Modal */}
      {editQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-6 max-w-lg w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-600 dark:text-gray-300 hover:text-red-600"
              onClick={() => setEditQuiz(null)}
            >
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-lg font-semibold mb-4">Edit Quiz</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Title</label>
                <input
                  type="text"
                  value={editQuizTitle}
                  onChange={e => setEditQuizTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <textarea
                  value={editQuizDescription}
                  onChange={e => setEditQuizDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Time Limit (minutes)</label>
                  <input
                    type="number"
                    min={1}
                    value={editQuizTimeLimit}
                    onChange={e => setEditQuizTimeLimit(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Attempt Limit</label>
                  <input
                    type="number"
                    min={1}
                    value={editQuizAttemptLimit}
                    onChange={e => setEditQuizAttemptLimit(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              {editQuizError && <div className="text-red-600 text-sm">{editQuizError}</div>}
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setEditQuiz(null)}
                  className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600"
                  type="button"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEditQuiz}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  disabled={editQuizLoading}
                  type="button"
                >
                  {editQuizLoading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Results Modal */}
      {resultsModalQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-6 max-w-2xl w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-600 dark:text-gray-300 hover:text-red-600"
              onClick={() => setResultsModalQuiz(null)}
            >
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-lg font-semibold mb-4">Quiz Results: {resultsModalQuiz.title}</h2>
            {resultsLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : quizAttempts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No attempts found for this quiz.</div>
            ) : (
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-2 px-3 text-gray-900 dark:text-white">Rank</th>
                      <th className="text-left py-2 px-3 text-gray-900 dark:text-white">Student</th>
                      <th className="text-left py-2 px-3 text-gray-900 dark:text-white">Score</th>
                      <th className="text-left py-2 px-3 text-gray-900 dark:text-white">Correct</th>
                      <th className="text-left py-2 px-3 text-gray-900 dark:text-white">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quizAttempts.map((a, idx) => (
                      <tr key={a.id} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-2 px-3 font-bold text-gray-900 dark:text-white">{idx + 1}</td>
                        <td className="py-2 px-3 text-gray-900 dark:text-white">{a.studentName}</td>
                        <td className="py-2 px-3 text-gray-900 dark:text-white">{a.score}%</td>
                        <td className="py-2 px-3 text-gray-900 dark:text-white">{a.correctAnswers}/{a.totalQuestions}</td>
                        <td className="py-2 px-3 text-gray-900 dark:text-white">{a.completedAt?.toDate ? a.completedAt.toDate().toLocaleString() : 'Unknown'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewContent;