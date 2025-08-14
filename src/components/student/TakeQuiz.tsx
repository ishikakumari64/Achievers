import React, { useState, useEffect } from 'react';
import { FileQuestion, Clock, CheckCircle, XCircle, Play, BarChart3, Calendar, User, AlertCircle } from 'lucide-react';
import { collection, getDocs, query, where, doc, getDoc, addDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';

interface Quiz {
  id: string;
  title: string;
  description: string;
  subject: string;
  teacherName: string;
  questions: Question[];
  timeLimit: number;
  attemptLimit: number;
  batchId: string;
  batchName: string;
  createdAt: any;
}

interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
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
  answers: { [questionId: string]: number };
}

const TakeQuiz: React.FC = () => {
  const { userData } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [questionId: string]: number }>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState<{ [quizId: string]: number }>({});

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        let quizzesQuery;
        if (userData?.batchId) {
          quizzesQuery = query(
            collection(db, 'quizzes'),
            where('batchId', '==', userData.batchId)
          );
        } else {
          quizzesQuery = collection(db, 'quizzes');
        }

        const snapshot = await getDocs(quizzesQuery);
        const quizzesData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Quiz[];

        setQuizzes(quizzesData);

        // Fetch attempt counts for each quiz
        const attemptCounts: { [quizId: string]: number } = {};
        for (const quiz of quizzesData) {
          const attemptsQuery = query(
            collection(db, 'quizAttempts'),
            where('quizId', '==', quiz.id),
            where('studentId', '==', userData?.uid)
          );
          const attemptsSnapshot = await getDocs(attemptsQuery);
          attemptCounts[quiz.id] = attemptsSnapshot.size;
        }
        setAttempts(attemptCounts);
      } catch (error) {
        console.error('Error fetching quizzes:', error);
      } finally {
        setLoading(false);
      }
    };

    if (userData?.uid) {
      fetchQuizzes();
    }
  }, [userData?.uid, userData?.batchId]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (quizStarted && timeLeft > 0) {
      timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
    } else if (timeLeft === 0 && quizStarted) {
      handleSubmitQuiz();
    }
    return () => clearTimeout(timer);
  }, [timeLeft, quizStarted]);

  const startQuiz = (quiz: Quiz) => {
    setSelectedQuiz(quiz);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setTimeLeft(quiz.timeLimit * 60); // Convert minutes to seconds
    setQuizStarted(true);
    setQuizCompleted(false);
    setScore(0);
  };

  const handleAnswerSelect = (questionId: string, optionIndex: number) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  const handleSubmitQuiz = async () => {
    if (!selectedQuiz) return;

    let correctCount = 0;
    selectedQuiz.questions.forEach(question => {
      if (answers[question.id] === question.correctAnswer) {
        correctCount++;
      }
    });

    const finalScore = Math.round((correctCount / selectedQuiz.questions.length) * 100);
    setScore(finalScore);

    try {
      const attemptData = {
        quizId: selectedQuiz.id,
        studentId: userData?.uid,
        studentName: userData?.name,
        score: finalScore,
        totalQuestions: selectedQuiz.questions.length,
        correctAnswers: correctCount,
        completedAt: new Date(),
        answers: answers,
        subject: selectedQuiz.subject,
        quizTitle: selectedQuiz.title
      };

      await addDoc(collection(db, 'quizAttempts'), attemptData);

      // Update quiz attempt count in Firestore
      const quizRef = doc(db, 'quizzes', selectedQuiz.id);
      await updateDoc(quizRef, {
        totalAttempts: increment(1)
      });

      // Immediately update local attempts state
      setAttempts(prev => ({
        ...prev,
        [selectedQuiz.id]: (prev[selectedQuiz.id] || 0) + 1
      }));

      setQuizCompleted(true);
      setQuizStarted(false);
    } catch (error) {
      console.error('Error submitting quiz:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (timestamp: any) => {
    if (timestamp?.toDate) {
      return timestamp.toDate().toLocaleDateString();
    }
    return 'Unknown date';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (userData && userData.verified === false) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative text-center" role="alert">
          <strong className="font-bold">Account Not Verified!</strong>
          <span className="block sm:inline ml-2">Your account is not verified. Please contact your administrator.</span>
        </div>
      </div>
    );
  }

  if (quizStarted && selectedQuiz) {
    const currentQuestion = selectedQuiz.questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / selectedQuiz.questions.length) * 100;

    return (
      <div className="space-y-6">
        {/* Quiz Header */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{selectedQuiz.title}</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">{selectedQuiz.description}</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 px-4 py-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <Clock className="w-5 h-5 text-red-600" />
                <span className="font-mono font-semibold text-red-600 dark:text-red-400">
                  {formatTime(timeLeft)}
                </span>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Question {currentQuestionIndex + 1} of {selectedQuiz.questions.length}
          </p>
        </div>

        {/* Question */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
            {currentQuestion.text}
          </h2>

          <div className="space-y-3">
            {currentQuestion.options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSelect(currentQuestion.id, index)}
                className={`w-full p-4 text-left rounded-xl border transition-all duration-200 ${
                  answers[currentQuestion.id] === index
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-900 dark:text-blue-100'
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 text-gray-900 dark:text-white'
                }`}
              >
                <div className="flex items-center">
                  <div className={`w-6 h-6 rounded-full border-2 mr-3 flex items-center justify-center ${
                    answers[currentQuestion.id] === index
                      ? 'border-blue-500 bg-blue-500'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}>
                    {answers[currentQuestion.id] === index && (
                      <CheckCircle className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <span className="font-medium">{option}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <button
              onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-6 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            
            {currentQuestionIndex === selectedQuiz.questions.length - 1 ? (
              <button
                onClick={handleSubmitQuiz}
                className="px-6 py-2 bg-gradient-to-r from-green-600 to-blue-600 text-white rounded-lg hover:from-green-700 hover:to-blue-700 transition-all duration-200"
              >
                Submit Quiz
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (quizCompleted && selectedQuiz) {
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
          <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Quiz Completed!</h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">
            Your score: <span className="font-bold text-blue-600 dark:text-blue-400">{score}%</span>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
              <p className="text-sm text-gray-600 dark:text-gray-400">Correct Answers</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {Math.round((score / 100) * selectedQuiz.questions.length)}/{selectedQuiz.questions.length}
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
              <p className="text-sm text-gray-600 dark:text-gray-400">Time Taken</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {formatTime(selectedQuiz.timeLimit * 60 - timeLeft)}
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
              <p className="text-sm text-gray-600 dark:text-gray-400">Performance</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Needs Improvement'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setSelectedQuiz(null);
              setQuizCompleted(false);
            }}
            className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
          >
            Back to Quizzes
          </button>
        </div>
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
              <FileQuestion className="w-6 h-6 mr-3 text-purple-600" />
              Available Quizzes
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Test your knowledge with interactive quizzes
            </p>
          </div>
          <div className="hidden md:block">
            <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Quizzes Grid */}
      {quizzes.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileQuestion className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Quizzes Available</h3>
          <p className="text-gray-600 dark:text-gray-400">
            No quizzes are available for your batch yet. Check back later!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {quizzes.map((quiz) => {
            const attemptCount = attempts[quiz.id] || 0;
            const canTakeQuiz = attemptCount < quiz.attemptLimit;

            return (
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
                      <User className="w-4 h-4 mr-2" />
                      {quiz.teacherName}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2" />
                      {formatDate(quiz.createdAt)}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Clock className="w-4 h-4 mr-2" />
                      {quiz.timeLimit} minutes
                    </div>
                  </div>

                  {/* Subject Badge */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300">
                      {quiz.subject}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {attemptCount}/{quiz.attemptLimit} attempts
                    </span>
                  </div>

                  {/* Action Button */}
                  {canTakeQuiz ? (
                    <button
                      onClick={() => startQuiz(quiz)}
                      className="w-full inline-flex items-center justify-center px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-medium rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Start Quiz
                    </button>
                  ) : (
                    <div className="w-full p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                      <div className="flex items-center text-red-700 dark:text-red-400 text-sm">
                        <AlertCircle className="w-4 h-4 mr-2" />
                        Attempt limit reached
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TakeQuiz;