import React, { useState, useEffect } from 'react';
import { Users, BookOpen, FileQuestion, BarChart3, TrendingUp, Calendar, Pin, Plus, Edit, Trash2, Save, X, Clock } from 'lucide-react';
import { collection, getDocs, query, where, orderBy, limit, addDoc, Timestamp, doc, updateDoc, deleteDoc, startAfter } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const AdminHome: React.FC = () => {
  const { userData } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalLectures: 0,
    totalQuizzes: 0,
    totalAttempts: 0
  });
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [lastVisible, setLastVisible] = useState<any>(null);
  const [hasMore, setHasMore] = useState(true);
  const [announcementText, setAnnouncementText] = useState('');
  const [announcementLoading, setAnnouncementLoading] = useState(false);
  const [announcementSuccess, setAnnouncementSuccess] = useState(false);
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [publishAt, setPublishAt] = useState<Date | null>(null);

  const fetchAnnouncements = async (reset = false) => {
    let annQuery = query(
      collection(db, 'announcements'),
      orderBy('pin', 'desc'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    if (!reset && lastVisible) {
      annQuery = query(
        collection(db, 'announcements'),
        orderBy('pin', 'desc'),
        orderBy('createdAt', 'desc'),
        startAfter(lastVisible),
        limit(10)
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
      setHasMore(snapshot.docs.length === 10);
    } catch (error) {
      console.error('Error fetching announcements:', error);
    }
  };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [usersSnapshot, lecturesSnapshot, quizzesSnapshot, attemptsSnapshot] = await Promise.all([
          getDocs(collection(db, 'users')),
          getDocs(collection(db, 'lectures')),
          getDocs(collection(db, 'quizzes')),
          getDocs(collection(db, 'quizAttempts'))
        ]);

        setStats({
          totalUsers: usersSnapshot.size,
          totalLectures: lecturesSnapshot.size,
          totalQuizzes: quizzesSnapshot.size,
          totalAttempts: attemptsSnapshot.size
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };

    fetchStats();
    fetchAnnouncements(true);
  }, []);

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementText.trim()) return;

    setAnnouncementLoading(true);
    try {
      const announcementData = {
        text: announcementText,
        createdBy: userData?.name || 'Admin',
        createdAt: Timestamp.now(),
        publishAt: publishAt ? Timestamp.fromDate(publishAt) : Timestamp.now(),
        pin: false
      };

      await addDoc(collection(db, 'announcements'), announcementData);
      setAnnouncementText('');
      setPublishAt(null);
      setAnnouncementSuccess(true);
      fetchAnnouncements(true);
      
      setTimeout(() => setAnnouncementSuccess(false), 3000);
    } catch (error) {
      console.error('Error posting announcement:', error);
    } finally {
      setAnnouncementLoading(false);
    }
  };

  const handleEditAnnouncement = (id: string, text: string) => {
    setEditingAnnouncementId(id);
    setEditingText(text);
  };

  const handleSaveEditAnnouncement = async (id: string) => {
    if (!editingText.trim()) return;
    try {
      await updateDoc(doc(db, 'announcements', id), { text: editingText });
      setEditingAnnouncementId(null);
      setEditingText('');
      fetchAnnouncements(true);
    } catch (error) {
      console.error('Error updating announcement:', error);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this announcement?')) return;
    try {
      await deleteDoc(doc(db, 'announcements', id));
      fetchAnnouncements(true);
    } catch (error) {
      console.error('Error deleting announcement:', error);
    }
  };

  const handlePinAnnouncement = async (id: string, currentPin: boolean) => {
    try {
      await updateDoc(doc(db, 'announcements', id), { pin: !currentPin });
      fetchAnnouncements(true);
    } catch (error) {
      console.error('Error pinning announcement:', error);
    }
  };

  const formatDate = (timestamp: any) => {
    if (timestamp?.toDate) {
      return timestamp.toDate().toLocaleDateString();
    }
    return 'Unknown date';
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-purple-600 to-red-600 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Welcome back, {userData?.name}!</h1>
            <p className="text-purple-100">Manage your learning platform and keep everyone informed</p>
          </div>
          <div className="hidden md:block">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <Users className="w-8 h-8" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Users</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalUsers}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Lectures</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalLectures}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Quizzes</p>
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
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Quiz Attempts</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalAttempts}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Announcement System */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Post Announcement */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center">
              <Plus className="w-5 h-5 mr-2 text-blue-600" />
              Post Announcement
            </h2>
          </div>
          <div className="p-6">
            <form onSubmit={handlePostAnnouncement} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Announcement Text
                </label>
                <textarea
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors resize-none"
                  rows={4}
                  placeholder="Enter your announcement..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Schedule (Optional)
                </label>
                <DatePicker
                  selected={publishAt}
                  onChange={(date) => setPublishAt(date)}
                  showTimeSelect
                  dateFormat="MMMM d, yyyy h:mm aa"
                  placeholderText="Select date and time (or leave for immediate)"
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
                />
              </div>

              {announcementSuccess && (
                <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl text-green-700 dark:text-green-400 text-sm">
                  Announcement posted successfully!
                </div>
              )}

              <button
                type="submit"
                disabled={announcementLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-xl font-medium hover:from-blue-700 hover:to-purple-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {announcementLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Posting...
                  </div>
                ) : (
                  'Post Announcement'
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Recent Announcements */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center">
              <Pin className="w-5 h-5 mr-2 text-red-500" />
              Recent Announcements
            </h2>
          </div>
          <div className="p-6 space-y-4 max-h-96 overflow-y-auto">
            {announcements.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No announcements yet</p>
            ) : (
              announcements.map((announcement) => (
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
                      {editingAnnouncementId === announcement.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-600 dark:text-white text-sm resize-none"
                            rows={2}
                          />
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleSaveEditAnnouncement(announcement.id)}
                              className="px-3 py-1 bg-green-600 text-white rounded-lg text-xs hover:bg-green-700 transition-colors"
                            >
                              <Save className="w-3 h-3 inline mr-1" />
                              Save
                            </button>
                            <button
                              onClick={() => {
                                setEditingAnnouncementId(null);
                                setEditingText('');
                              }}
                              className="px-3 py-1 bg-gray-600 text-white rounded-lg text-xs hover:bg-gray-700 transition-colors"
                            >
                              <X className="w-3 h-3 inline mr-1" />
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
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
                            {announcement.publishAt && announcement.publishAt.toDate() > new Date() && (
                              <>
                                <Clock className="w-3 h-3 ml-2 mr-1" />
                                Scheduled
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex items-center space-x-1 ml-2">
                      <button
                        onClick={() => handlePinAnnouncement(announcement.id, announcement.pin)}
                        className={`p-1 rounded transition-colors ${
                          announcement.pin 
                            ? 'text-yellow-600 hover:text-yellow-700' 
                            : 'text-gray-400 hover:text-gray-600'
                        }`}
                        title={announcement.pin ? 'Unpin' : 'Pin'}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEditAnnouncement(announcement.id, announcement.text)}
                        className="p-1 text-gray-400 hover:text-blue-600 rounded transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteAnnouncement(announcement.id)}
                        className="p-1 text-gray-400 hover:text-red-600 rounded transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
            {hasMore && (
              <button
                onClick={() => fetchAnnouncements(false)}
                className="w-full py-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
              >
                Load More Announcements
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Platform Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Platform Overview</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Key metrics and system status</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">User Management</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {stats.totalUsers} registered users
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <BookOpen className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Content Library</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {stats.totalLectures} lectures available
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <BarChart3 className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Engagement</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {stats.totalAttempts} quiz attempts
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminHome;