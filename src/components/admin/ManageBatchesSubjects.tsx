import React, { useEffect, useState } from 'react';
import {
  Users,
  BookOpen,
  Plus,
  Trash2,
  Edit,
  Save,
  X,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import {
  fetchBatches,
  fetchSubjects,
  addBatch,
  addSubject,
  updateBatch,
  updateSubject,
  deleteBatch,
  deleteSubject,
  Batch,
  Subject
} from '../../firebase/batchSubjectUtils';

const ManageBatchesSubjects: React.FC = () => {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [batchName, setBatchName] = useState('');
  const [batchDesc, setBatchDesc] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [subjectDesc, setSubjectDesc] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingBatch, setEditingBatch] = useState<string | null>(null);
  const [editingSubject, setEditingSubject] = useState<string | null>(null);
  const [editBatchName, setEditBatchName] = useState('');
  const [editBatchDesc, setEditBatchDesc] = useState('');
  const [editSubjectName, setEditSubjectName] = useState('');
  const [editSubjectDesc, setEditSubjectDesc] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [batchesData, subjectsData] = await Promise.all([
        fetchBatches(),
        fetchSubjects()
      ]);
      setBatches(batchesData);
      setSubjects(subjectsData);
    } catch (error) {
      console.error('Error loading data:', error);
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addBatch(batchName, batchDesc);
      setBatchName('');
      setBatchDesc('');
      setSuccess('Batch added successfully!');
      setTimeout(() => setSuccess(''), 3000);
      loadData();
    } catch (error) {
      setError('Failed to add batch');
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addSubject(subjectName, subjectDesc);
      setSubjectName('');
      setSubjectDesc('');
      setSuccess('Subject added successfully!');
      setTimeout(() => setSuccess(''), 3000);
      loadData();
    } catch (error) {
      setError('Failed to add subject');
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleDeleteBatch = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this batch?')) {
      try {
        await deleteBatch(id);
        setSuccess('Batch deleted successfully!');
        setTimeout(() => setSuccess(''), 3000);
        loadData();
      } catch (error) {
        setError('Failed to delete batch');
        setTimeout(() => setError(''), 3000);
      }
    }
  };

  const handleDeleteSubject = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this subject?')) {
      try {
        await deleteSubject(id);
        setSuccess('Subject deleted successfully!');
        setTimeout(() => setSuccess(''), 3000);
        loadData();
      } catch (error) {
        setError('Failed to delete subject');
        setTimeout(() => setError(''), 3000);
      }
    }
  };

  const startEditBatch = (batch: Batch) => {
    setEditingBatch(batch.id);
    setEditBatchName(batch.name);
    setEditBatchDesc(batch.description || '');
  };

  const startEditSubject = (subject: Subject) => {
    setEditingSubject(subject.id);
    setEditSubjectName(subject.name);
    setEditSubjectDesc(subject.description || '');
  };

  const saveEditBatch = async () => {
    if (!editingBatch) return;
    try {
      await updateBatch(editingBatch, {
        name: editBatchName,
        description: editBatchDesc
      });
      setEditingBatch(null);
      setSuccess('Batch updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
      loadData();
    } catch (error) {
      setError('Failed to update batch');
      setTimeout(() => setError(''), 3000);
    }
  };

  const saveEditSubject = async () => {
    if (!editingSubject) return;
    try {
      await updateSubject(editingSubject, {
        name: editSubjectName,
        description: editSubjectDesc
      });
      setEditingSubject(null);
      setSuccess('Subject updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
      loadData();
    } catch (error) {
      setError('Failed to update subject');
      setTimeout(() => setError(''), 3000);
    }
  };

  const cancelEdit = () => {
    setEditingBatch(null);
    setEditingSubject(null);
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
              <Users className="w-6 h-6 mr-3 text-indigo-600" />
              Manage Batches & Subjects
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Create and manage batches/classes and subjects for your platform
            </p>
          </div>
          <div className="hidden md:block">
            <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="flex items-center p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mr-3" />
          <span className="text-green-700 dark:text-green-300">{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-3" />
          <span className="text-red-700 dark:text-red-300">{error}</span>
        </div>
      )}

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Batches */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <Users className="w-5 h-5 mr-2 text-blue-600" />
            Batches/Classes ({batches.length})
          </h3>

          <form onSubmit={handleAddBatch} className="mb-6 space-y-3">
            <input
              type="text"
              placeholder="Batch/Class Name"
              value={batchName}
              onChange={e => setBatchName(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={batchDesc}
              onChange={e => setBatchDesc(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Batch
            </button>
          </form>

          <div className="space-y-3">
            {batches.map(batch => (
              <div key={batch.id} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600">
                {editingBatch === batch.id ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editBatchName}
                      onChange={e => setEditBatchName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-600 dark:text-white"
                    />
                    <input
                      type="text"
                      value={editBatchDesc}
                      onChange={e => setEditBatchDesc(e.target.value)}
                      placeholder="Description"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-600 dark:text-white"
                    />
                    <div className="flex space-x-2">
                      <button
                        onClick={saveEditBatch}
                        className="px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                      >
                        <Save className="w-4 h-4" />
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="px-3 py-1 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">{batch.name}</h4>
                      {batch.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">{batch.description}</p>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => startEditBatch(batch)}
                        className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteBatch(batch.id)}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Subjects */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <BookOpen className="w-5 h-5 mr-2 text-purple-600" />
            Subjects ({subjects.length})
          </h3>

          <form onSubmit={handleAddSubject} className="mb-6 space-y-3">
            <input
              type="text"
              placeholder="Subject Name"
              value={subjectName}
              onChange={e => setSubjectName(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={subjectDesc}
              onChange={e => setSubjectDesc(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-medium rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Subject
            </button>
          </form>

          <div className="space-y-3">
            {subjects.map(subject => (
              <div key={subject.id} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600">
                {editingSubject === subject.id ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editSubjectName}
                      onChange={e => setEditSubjectName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-600 dark:text-white"
                    />
                    <input
                      type="text"
                      value={editSubjectDesc}
                      onChange={e => setEditSubjectDesc(e.target.value)}
                      placeholder="Description"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-600 dark:text-white"
                    />
                    <div className="flex space-x-2">
                      <button
                        onClick={saveEditSubject}
                        className="px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                      >
                        <Save className="w-4 h-4" />
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="px-3 py-1 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">{subject.name}</h4>
                      {subject.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">{subject.description}</p>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => startEditSubject(subject)}
                        className="p-2 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteSubject(subject.id)}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManageBatchesSubjects; 