import React, { useState, useEffect } from 'react';
import { BookOpen, FileQuestion, BarChart3, TrendingUp, Users, Calendar, Clock, Pin } from 'lucide-react';
import { collection, getDocs, query, orderBy, limit, where, Timestamp, startAfter } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';

interface StudentHomeProps {
  setActiveTab?: (tab: string) => void;
}

const StudentHome: React.FC<StudentHomeProps> = ({ setActiveTab }) => {
  const { userData } = useAuth();
  const [lectureCount, setLectureCount] = useState(0);
  const [quizCount, setQuizCount] = useState(0);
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
      // Fetch lecture and quiz counts for student's batch
      const fetchCounts = async () => {
        try {
          const lectureQuery = query(
            collection(db, 'lectures'),
            where('batchId', '==', userData.batchId)
          );
          const quizQuery = query(
            collection(db, 'quizzes'),
            where('batchId', '==', userData.batchId)
          );

          const [lectureSnapshot, quizSnapshot] = await Promise.all([
            getDocs(lectureQuery),
            getDocs(quizQuery)
          ]);

          setLectureCount(lectureSnapshot.size);
          setQuizCount(quizSnapshot.size);
        } catch (error) {
          console.error('Error fetching counts:', error);
        }
      };

      fetchCounts();
      fetchAnnouncements(true);
    }
  }, [userData?.uid]);

  const formatDate = (timestamp: any) => {
    if (timestamp?.toDate) {
      return timestamp.toDate().toLocaleDateString();
    }
    return 'Unknown date';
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

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Welcome back, {userData?.name}!</h1>
            <p className="text-blue-100">Ready to continue your learning journey?</p>
          </div>
          <div className="hidden md:block">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <Users className="w-8 h-8" />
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
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Available Lectures</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{lectureCount}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Available Quizzes</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{quizCount}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
              <FileQuestion className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Your Batch</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">{userData?.batchName || 'Not Assigned'}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Progress</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">Active</p>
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
          <p className="text-gray-600 dark:text-gray-400 mt-1">Get started with your learning activities</p>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <button 
            className="group p-4 rounded-xl border border-gray-200 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-200 text-left"
            onClick={() => setActiveTab && setActiveTab('lectures')}
          >
            <div className="flex items-center mb-3">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center group-hover:bg-blue-200 dark:group-hover:bg-blue-800/50 transition-colors">
                <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Browse Lectures</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Access your course materials and study resources</p>
          </button>

          <button 
            className="group p-4 rounded-xl border border-gray-200 dark:border-gray-600 hover:border-purple-300 dark:hover:border-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all duration-200 text-left"
            onClick={() => setActiveTab && setActiveTab('quiz')}
          >
            <div className="flex items-center mb-3">
              <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center group-hover:bg-purple-200 dark:group-hover:bg-purple-800/50 transition-colors">
                <FileQuestion className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Take a Quiz</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Test your knowledge and track your progress</p>
          </button>

          <button 
            className="group p-4 rounded-xl border border-gray-200 dark:border-gray-600 hover:border-green-300 dark:hover:border-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all duration-200 text-left"
            onClick={() => setActiveTab && setActiveTab('scores')}
          >
            <div className="flex items-center mb-3">
              <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center group-hover:bg-green-200 dark:group-hover:bg-green-800/50 transition-colors">
                <BarChart3 className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">View My Progress</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Check your scores and performance analytics</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default StudentHome;