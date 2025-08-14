import React, { useState, useEffect } from 'react';
import { Upload, FileText, Save, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import { fetchBatches, fetchSubjects, Batch, Subject } from '../../firebase/batchSubjectUtils';

const UploadNote: React.FC = () => {
  const { userData } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [driveLink, setDriveLink] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [batches, setBatches] = useState<Batch[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [batchesData, subjectsData] = await Promise.all([
          fetchBatches(),
          fetchSubjects()
        ]);
        setBatches(batchesData);
        setSubjects(subjectsData);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    fetchData();
  }, []);

  // Helper to extract file ID from Google Drive link
  const extractDriveFileId = (url: string) => {
    const match = url.match(/[-\w]{25,}/);
    return match ? match[0] : '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    if (!title || !description || !driveLink || !selectedSubject || !selectedBatch) {
      setError('Please fill in all fields and provide a Google Drive link');
      setLoading(false);
      return;
    }

    const fileId = extractDriveFileId(driveLink);
    if (!fileId) {
      setError('Invalid Google Drive link. Please check and try again.');
      setLoading(false);
      return;
    }
    const embedUrl = `https://drive.google.com/file/d/${fileId}/preview`;

    try {
      const selectedBatchData = batches.find(batch => batch.id === selectedBatch);
      const selectedSubjectData = subjects.find(subject => subject.id === selectedSubject);

      const noteData = {
        title,
        description,
        driveFileId: fileId,
        embedUrl,
        subject: selectedSubjectData?.name || '',
        subjectId: selectedSubject,
        teacherId: userData?.uid,
        teacherName: userData?.name,
        batchId: selectedBatch,
        batchName: selectedBatchData?.name,
        createdAt: new Date()
      };

      await addDoc(collection(db, 'notes'), noteData);

      setSuccess(true);
      setTitle('');
      setDescription('');
      setDriveLink('');
      setSelectedSubject('');
      setSelectedBatch('');
    } catch (error) {
      console.error('Error saving note:', error);
      setError('Failed to save note. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
              <Upload className="w-6 h-6 mr-3 text-blue-600" />
              Add Note/Assignment (Google Drive)
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Paste a Google Drive shareable link for your PDF note/assignment
            </p>
          </div>
          <div className="hidden md:block">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Note/Assignment Title *
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
              placeholder="Enter note/assignment title..."
              required
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description *
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors resize-none"
              placeholder="Describe the note or assignment..."
              required
            />
          </div>

          {/* Google Drive Link */}
          <div>
            <label htmlFor="driveLink" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Google Drive Shareable Link *
            </label>
            <input
              type="url"
              id="driveLink"
              value={driveLink}
              onChange={(e) => setDriveLink(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
              placeholder="Paste Google Drive shareable link here..."
              required
            />
            {driveLink && (
              <div className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                File ID: {extractDriveFileId(driveLink) || 'Invalid link'}
              </div>
            )}
          </div>

          {/* Subject and Batch Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="subject" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Subject *
              </label>
              <select
                id="subject"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors appearance-none"
                required
              >
                <option value="">Select Subject</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>{subject.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="batch" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Batch/Class *
              </label>
              <select
                id="batch"
                value={selectedBatch}
                onChange={(e) => setSelectedBatch(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors appearance-none"
                required
              >
                <option value="">Select Batch</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>{batch.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Error/Success Messages */}
          {error && (
            <div className="flex items-center p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
              <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-3" />
              <span className="text-red-700 dark:text-red-300">{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mr-3" />
              <span className="text-green-700 dark:text-green-300">Note/Assignment saved successfully!</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-xl hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-2" />
                  Save Note/Assignment
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Guidelines */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4 flex items-center">
          <AlertCircle className="w-5 h-5 mr-2" />
          Upload Guidelines
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-800 dark:text-blue-200">
          <div className="space-y-2">
            <p>• Upload your PDF to Google Drive and set sharing to "Anyone with the link"</p>
            <p>• Paste the shareable link here</p>
            <p>• Only PDF files are supported for embedding</p>
          </div>
          <div className="space-y-2">
            <p>• Select the appropriate subject and batch for your note/assignment</p>
            <p>• Ensure the PDF is clear and readable</p>
            <p>• Keep descriptions concise but informative</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadNote; 