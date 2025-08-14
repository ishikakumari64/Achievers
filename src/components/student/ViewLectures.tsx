import React, { useState, useEffect } from 'react';
import { BookOpen, Play, Calendar, User, Search, Filter, Eye, X, FileText } from 'lucide-react';
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import { fetchSubjects } from '../../firebase/batchSubjectUtils';

interface Lecture {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  subject: string;
  teacherName: string;
  createdAt: Timestamp;
  batchId: string;
  batchName: string;
}

interface Note {
  id: string;
  title: string;
  description: string;
  pdfUrl: string;
  embedUrl: string; // Added embedUrl
  subject: string;
  teacherName: string;
  createdAt: Timestamp;
  batchId: string;
  batchName: string;
}

const ViewLectures: React.FC = () => {
  const { userData } = useAuth();
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<Lecture | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'lectures' | 'notes'>('lectures');
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [showNoteModal, setShowNoteModal] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch lectures
        let lecturesQuery;
        if (userData?.batchId) {
          lecturesQuery = query(
            collection(db, 'lectures'),
            where('batchId', '==', userData.batchId)
          );
        } else {
          lecturesQuery = collection(db, 'lectures');
        }

        const snapshot = await getDocs(lecturesQuery);
        const lecturesData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Lecture[];

        setLectures(lecturesData);
        
        // Fetch notes
        let notesQuery;
        if (userData?.batchId) {
          notesQuery = query(
            collection(db, 'notes'),
            where('batchId', '==', userData.batchId)
          );
        } else {
          notesQuery = collection(db, 'notes');
        }
        const notesSnapshot = await getDocs(notesQuery);
        const notesData = notesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Note[];
        setNotes(notesData);

        // Fetch subjects from database
        const subjectsData = await fetchSubjects();
        const subjectNames = subjectsData.map(subject => subject.name);
        setSubjects(subjectNames);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (userData?.uid) {
      fetchData();
    }
  }, [userData?.uid, userData?.batchId]);

  const filteredLectures = lectures.filter(lecture => {
    const matchesSearch = lecture.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lecture.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lecture.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = selectedSubject === '' || lecture.subject === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  const filteredNotes = notes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         note.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         note.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = selectedSubject === '' || note.subject === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  const formatDate = (timestamp: Timestamp | null | undefined) => {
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

  const handleWatchVideo = (lecture: Lecture) => {
    setSelectedVideo(lecture);
    setShowVideoModal(true);
  };

  const closeVideoModal = () => {
    setShowVideoModal(false);
    setSelectedVideo(null);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
              {activeTab === 'lectures' ? (
                <BookOpen className="w-6 h-6 mr-3 text-blue-600" />
              ) : (
                <FileText className="w-6 h-6 mr-3 text-green-600" />
              )}
              {activeTab === 'lectures' ? 'Available Lectures' : 'Available Notes/Assignments'}
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {activeTab === 'lectures'
                ? `${filteredLectures.length} lecture${filteredLectures.length !== 1 ? 's' : ''} available`
                : `${filteredNotes.length} note${filteredNotes.length !== 1 ? 's' : ''} available`}
            </p>
          </div>
          <div className="hidden md:block">
            <div className={`w-12 h-12 bg-gradient-to-r ${activeTab === 'lectures' ? 'from-blue-500 to-purple-500' : 'from-green-500 to-blue-500'} rounded-xl flex items-center justify-center`}>
              {activeTab === 'lectures' ? (
                <Play className="w-6 h-6 text-white" />
              ) : (
                <FileText className="w-6 h-6 text-white" />
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 rounded-xl p-1 mb-4">
          <button
            onClick={() => setActiveTab('lectures')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'lectures'
                ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4 inline mr-2" />
            Lectures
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
            Notes/Assignments
          </button>
        </div>

        {/* Search and Filter */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder={activeTab === 'lectures' ? 'Search lectures...' : 'Search notes...'}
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
                : 'No lectures are available for your batch yet.'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLectures.map((lecture) => (
              <div
                key={lecture.id}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-200 transform hover:scale-[1.02]"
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
                      <User className="w-4 h-4 mr-2" />
                      {lecture.teacherName}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2" />
                      {formatDate(lecture.createdAt)}
                    </div>
                  </div>

                  {/* Subject Badge */}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                      {lecture.subject}
                    </span>
                    <button
                      onClick={() => handleWatchVideo(lecture)}
                      className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-medium rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      Watch
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        filteredNotes.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Notes/Assignments Found</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {searchTerm || selectedSubject 
                ? 'Try adjusting your search or filter criteria.'
                : 'No notes or assignments are available for your batch yet.'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredNotes.map((note) => (
              <div
                key={note.id}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-200 transform hover:scale-[1.02]"
              >
                {/* PDF Thumbnail/Preview */}
                <div className="relative h-48 bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                  <FileText className="w-12 h-12 text-gray-400" />
                  <button
                    className="absolute bottom-2 right-2 px-3 py-1 bg-green-600 text-white text-xs rounded-lg shadow hover:bg-green-700"
                    onClick={() => { setSelectedNote(note); setShowNoteModal(true); }}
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
                      <User className="w-4 h-4 mr-2" />
                      {note.teacherName}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4 mr-2" />
                      {formatDate(note.createdAt)}
                    </div>
                  </div>
                  {/* Subject Badge */}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                      {note.subject}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Video Modal */}
      {showVideoModal && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {selectedVideo.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  by {selectedVideo.teacherName}
                </p>
              </div>
              <button
                onClick={closeVideoModal}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Video Player */}
            <div className="p-6">
              <div className="aspect-video bg-gray-100 dark:bg-gray-700 rounded-xl overflow-hidden">
                {extractVideoId(selectedVideo.videoUrl) ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${extractVideoId(selectedVideo.videoUrl)}?autoplay=1&controls=1&modestbranding=1&rel=0`}
                    title={selectedVideo.title}
                    className="w-full h-full"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <p className="text-gray-500 dark:text-gray-400">Invalid video URL</p>
                  </div>
                )}
              </div>

              {/* Video Description */}
              <div className="mt-6">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Description</h4>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                  {selectedVideo.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PDF Modal */}
      {showNoteModal && selectedNote && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {selectedNote.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  by {selectedNote.teacherName}
                </p>
              </div>
              <button
                onClick={() => { setShowNoteModal(false); setSelectedNote(null); }}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* PDF Viewer */}
            <div className="p-6">
              <div className="w-full h-[70vh]">
                <iframe
                  src={selectedNote.embedUrl}
                  title={selectedNote.title}
                  className="w-full h-full rounded-xl border border-gray-200 dark:border-gray-700"
                  frameBorder="0"
                  allowFullScreen
                />
              </div>

              {/* Note Description */}
              <div className="mt-6">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Description</h4>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                  {selectedNote.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewLectures;