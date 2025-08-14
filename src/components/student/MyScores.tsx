import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, TrendingDown, Target, Calendar, Award, Clock, CheckCircle, XCircle } from 'lucide-react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';

interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  subject: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  completedAt: any;
  timeSpent?: number;
}

const MyScores: React.FC = () => {
  const { userData } = useAuth();
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAttempts: 0,
    averageScore: 0,
    bestScore: 0,
    totalQuestions: 0,
    correctAnswers: 0,
    improvement: 0
  });

  useEffect(() => {
    const fetchAttempts = async () => {
      try {
        const attemptsQuery = query(
          collection(db, 'quizAttempts'),
          where('studentId', '==', userData?.uid)
        );
        const snapshot = await getDocs(attemptsQuery);
        const attemptsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as QuizAttempt[];

        // Sort by completion date (most recent first)
        attemptsData.sort((a, b) => {
          const dateA = a.completedAt?.toDate ? a.completedAt.toDate() : new Date(a.completedAt);
          const dateB = b.completedAt?.toDate ? b.completedAt.toDate() : new Date(b.completedAt);
          return dateB.getTime() - dateA.getTime();
        });

        setAttempts(attemptsData);

        // Calculate statistics
        if (attemptsData.length > 0) {
          const totalAttempts = attemptsData.length;
          const totalScore = attemptsData.reduce((sum, attempt) => sum + attempt.score, 0);
          const averageScore = Math.round(totalScore / totalAttempts);
          const bestScore = Math.max(...attemptsData.map(attempt => attempt.score));
          const totalQuestions = attemptsData.reduce((sum, attempt) => sum + attempt.totalQuestions, 0);
          const correctAnswers = attemptsData.reduce((sum, attempt) => sum + attempt.correctAnswers, 0);

          // Calculate improvement (compare recent 5 vs previous 5)
          let improvement = 0;
          if (attemptsData.length >= 10) {
            const recent5 = attemptsData.slice(0, 5);
            const previous5 = attemptsData.slice(5, 10);
            const recentAvg = recent5.reduce((sum, attempt) => sum + attempt.score, 0) / 5;
            const previousAvg = previous5.reduce((sum, attempt) => sum + attempt.score, 0) / 5;
            improvement = Math.round(recentAvg - previousAvg);
          }

          setStats({
            totalAttempts,
            averageScore,
            bestScore,
            totalQuestions,
            correctAnswers,
            improvement
          });
        }
      } catch (error) {
        console.error('Error fetching attempts:', error);
      } finally {
        setLoading(false);
      }
    };

    if (userData?.uid) {
      fetchAttempts();
    }
  }, [userData?.uid]);

  const formatDate = (timestamp: any) => {
    if (timestamp?.toDate) {
      return timestamp.toDate().toLocaleDateString();
    }
    return 'Unknown date';
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getPerformanceIcon = (score: number) => {
    if (score >= 80) return <Award className="w-5 h-5 text-green-600 dark:text-green-400" />;
    if (score >= 60) return <CheckCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />;
    return <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />;
  };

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const subjectStats = attempts.reduce((acc, attempt) => {
    const subject = attempt.subject || 'Unknown';
    if (!acc[subject]) {
      acc[subject] = { total: 0, count: 0 };
    }
    acc[subject].total += attempt.score;
    acc[subject].count += 1;
    return acc;
  }, {} as { [key: string]: { total: number; count: number } });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
              <BarChart3 className="w-6 h-6 mr-3 text-green-600" />
              My Performance
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Track your quiz performance and progress
            </p>
          </div>
          <div className="hidden md:block">
            <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-blue-500 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Attempts</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalAttempts}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <Target className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Score</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.averageScore}%</p>
            </div>
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Best Score</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.bestScore}%</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
              <Award className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Progress</p>
              <p className={`text-lg font-semibold ${stats.improvement >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {stats.improvement >= 0 ? '+' : ''}{stats.improvement}%
              </p>
            </div>
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
              {stats.improvement >= 0 ? (
                <TrendingUp className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              ) : (
                <TrendingDown className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Performance Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject Performance */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Subject Performance</h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Your scores by subject</p>
          </div>
          <div className="p-6">
            {attempts.length === 0 ? (
              <div className="text-center py-8">
                <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 dark:text-gray-400">No quiz attempts yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(subjectStats).map(([subject, data]) => (
                  <div key={subject} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{subject}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{data.count} attempts</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold ${getPerformanceColor(Math.round(data.total / data.count))}`}>
                        {Math.round(data.total / data.count)}%
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Average</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Performance */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Recent Performance</h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Your latest quiz results</p>
          </div>
          <div className="p-6">
            {attempts.length === 0 ? (
              <div className="text-center py-8">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 dark:text-gray-400">No recent attempts</p>
              </div>
            ) : (
              <div className="space-y-4">
                {attempts.slice(0, 5).map((attempt) => (
                  <div key={attempt.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                    <div className="flex items-center space-x-3">
                      {getPerformanceIcon(attempt.score)}
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                          {attempt.quizTitle || 'Unknown Quiz'}
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {(attempt.subject || 'Unknown')} • {formatDate(attempt.completedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold ${getPerformanceColor(attempt.score)}`}>
                        {attempt.score}%
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {attempt.correctAnswers}/{attempt.totalQuestions}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* All Attempts */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">All Quiz Attempts</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Complete history of your quiz performance</p>
        </div>
        <div className="p-6">
          {attempts.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Quiz Attempts Yet</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Start taking quizzes to see your performance analytics here!
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">Quiz</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">Subject</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">Score</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">Correct</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((attempt) => (
                    <tr key={attempt.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-3">
                          {getPerformanceIcon(attempt.score)}
                          <span className="font-medium text-gray-900 dark:text-white">{attempt.quizTitle}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                          {attempt.subject}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`font-semibold ${getPerformanceColor(attempt.score)}`}>
                          {attempt.score}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        {attempt.correctAnswers}/{attempt.totalQuestions}
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        {formatDate(attempt.completedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyScores;