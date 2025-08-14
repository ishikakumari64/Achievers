import React, { useState, useEffect } from 'react';
import { BookOpen, FileQuestion, Users, TrendingUp, Calendar, Pin, Upload, PlusCircle } from 'lucide-react';
import { collection, query, where, getDocs, orderBy, limit, Timestamp, startAfter } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';

interface DashboardHomeProps {
  setActiveTab?: (tab: string) => void;
}

const DashboardHome: React.FC<DashboardHomeProps> = ({ setActiveTab }) => {
  const { userData } = useAuth();
  const [stats, setStats] = useState({
    totalLectures: 0,
    totalQuizzes: 0,
    totalStudents: 0,
    totalAttempts: 0
  });
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [lastVisible, setLastVisible] = useState<any>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);

  const fetchAnnouncements = async (reset = false) => {
    setLoadingAnnouncements(true);
    let now = Timestamp.now();
    let annQuery = query(
      collection(db, 'announcements'),
      where('publishAt', '<=', now),
      orderBy('pin', 'desc'),
      orderBy('publishAt', 'desc'),
      limit(5)
    );

    if (!reset && lastVisible) {
      annQuery = query(
        collection(db, 'announcements'),
        where('publishAt', '<=', now),
        orderBy('pin', 'desc'),
        orderBy('publishAt', 'desc'),
        startAfter(lastVisible),
        limit(5)
      );
    }

    try {
      const snapshot = await getDocs(annQuery);
      const newAnnouncements = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      if (reset) {
        setAnnouncements(newAnnouncements);
      } else {
        setAnnouncements(prev => [...prev, ...newAnnouncements]);
      }
      
      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === 5);
    } catch (error) {
      console.error('Error fetching announcements:', error);
    } finally {
      setLoadingAnnouncements(false);
    }
  };

  useEffect(() => {
    if (userData?.uid) {
      const fetchStats = async () => {
        try {
          // Get teacher's lectures
          const lecturesQuery = query(
            collection(db, 'lectures'),
            where('teacherId', '==', userData.uid)
          );
          const lecturesSnapshot = await getDocs(lecturesQuery);

          // Get teacher's quizzes
          const quizzesQuery = query(
            collection(db, 'quizzes'),
            where('teacherId', '==', userData.uid)
          );
          const quizzesSnapshot = await getDocs(quizzesQuery);

          // Get students in teacher's batches
          let studentsSnapshot = { size: 0 };
          if (Array.isArray(userData.batchIds) && userData.batchIds.length > 0) {
            const studentsQuery = query(
              collection(db, 'users'),
              where('role', '==', 'student'),
              where('batchId', 'in', userData.batchIds)
            );
            studentsSnapshot = await getDocs(studentsQuery);
          }

          // Get total attempts for teacher's quizzes
          const quizIds = quizzesSnapshot.docs.map(doc => doc.id);
          let totalAttempts = 0;
          if (quizIds.length > 0) {
            const attemptsQuery = query(
              collection(db, 'quizAttempts'),
              where('quizId', 'in', quizIds)
            );
            const attemptsSnapshot = await getDocs(attemptsQuery);
            totalAttempts = attemptsSnapshot.size;
          }

          setStats({
            totalLectures: lecturesSnapshot.size,
            totalQuizzes: quizzesSnapshot.size,
            totalStudents: studentsSnapshot.size,
            totalAttempts
          });
        } catch (error) {
          console.error('Error fetching stats:', error);
        }
      };

      fetchStats();
      fetchAnnouncements(true);
    }
  }, [userData?.uid]);

  const formatDate = (timestamp: any) => {
    if (timestamp?.toDate) {
      return timestamp.toDate().toLocaleDateString();
    }
    return 'Unknown date';
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Welcome back, {userData?.name}!</h1>
            <p className="text-green-100">Ready to inspire and educate your students?</p>
          </div>
          <div className="hidden md:block">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <BookOpen className="w-8 h-8" />
            </div>
          </div>
        </div>
      </div>

      {/* Announcements Section */}
      {announcements.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center">
              <Pin className="w-5 h-5 mr-2 text-red-500" />
              Latest Announcements
            </h2>
          </div>
          <div className="p-6 space-y-4">
            {announcements.map((announcement) => (
              <div
                key={announcement.id}
                className={`p-4 rounded-xl border transition-all duration-200 ${
                  announcement.pin
                    ? 'bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-yellow-200 dark:border-yellow-700'
                    : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${
                      announcement.pin 
                        ? 'text-yellow-800 dark:text-yellow-200' 
                        : 'text-gray-900 dark:text-white'
                    }`}>
                      {announcement.text}
                    </p>
                    <div className="flex items-center mt-2 text-xs text-gray-500 dark:text-gray-400">
                      <Calendar className="w-3 h-3 mr-1" />
                      {formatDate(announcement.publishAt || announcement.createdAt)}
                    </div>
                  </div>
                  {announcement.pin && (
                    <Pin className="w-4 h-4 text-yellow-500 flex-shrink-0 ml-2" />
                  )}
                </div>
              </div>
            ))}
            {hasMore && (
              <button
                onClick={() => fetchAnnouncements(false)}
                disabled={loadingAnnouncements}
                className="w-full py-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
              >
                {loadingAnnouncements ? 'Loading...' : 'Load More Announcements'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Your Lectures</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalLectures}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Your Quizzes</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalQuizzes}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
              <FileQuestion className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Your Students</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalStudents}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Quiz Attempts</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalAttempts}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Quick Actions</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Create and manage your educational content</p>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div 
            className="group p-4 rounded-xl border border-gray-200 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-200 cursor-pointer"
            onClick={() => setActiveTab && setActiveTab('upload')}
          >
            <div className="flex items-center mb-3">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center group-hover:bg-blue-200 dark:group-hover:bg-blue-800/50 transition-colors">
                <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Upload New Lecture</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Share educational content with your students</p>
          </div>

          <div 
            className="group p-4 rounded-xl border border-gray-200 dark:border-gray-600 hover:border-purple-300 dark:hover:border-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all duration-200 cursor-pointer"
            onClick={() => setActiveTab && setActiveTab('quiz')}
          >
            <div className="flex items-center mb-3">
              <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center group-hover:bg-purple-200 dark:group-hover:bg-purple-800/50 transition-colors">
                <PlusCircle className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Create New Quiz</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Assess student understanding with interactive quizzes</p>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Teaching Overview</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Your educational impact at a glance</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <BookOpen className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Content Creation</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {stats.totalLectures} lectures uploaded
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <FileQuestion className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Assessment</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {stats.totalQuizzes} quizzes created
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Student Engagement</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {stats.totalStudents} students in your classes
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;