import React, { useState, useEffect } from 'react';
import { Users, Search, BarChart3, Award, Eye, X, User } from 'lucide-react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { fetchBatches } from '../../firebase/batchSubjectUtils';

interface Student {
  id: string;
  uid: string;
  email: string;
  name: string;
  batchId?: string;
  batchName?: string;
  createdAt: any;
}

interface QuizAttempt {
  id: string;
  studentId: string;
  quizId: string;
  quizTitle: string;
  subject: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  completedAt: any;
}

const StudentManagement: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [batches, setBatches] = useState<{id: string, name: string}[]>([]);
  const [batchFilter, setBatchFilter] = useState('all');

  useEffect(() => {
    fetchData();
    fetchBatchesList();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'), orderBy('createdAt', 'desc'));
      const studentsSnapshot = await getDocs(studentsQuery);
      const studentsData = studentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Student[];
      setStudents(studentsData);
      const attemptsSnapshot = await getDocs(collection(db, 'quizAttempts'));
      const attemptsData = attemptsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as QuizAttempt[];
      setAttempts(attemptsData);
    } catch (error) {
      console.error('Error fetching students or attempts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBatchesList = async () => {
    try {
      const batchList = await fetchBatches();
      setBatches(batchList);
    } catch (error) {
      setBatches([]);
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBatch = batchFilter === 'all' || student.batchId === batchFilter;
    return matchesSearch && matchesBatch;
  });

  const getStats = (studentId: string) => {
    const studentAttempts = attempts.filter(a => a.studentId === studentId);
    if (studentAttempts.length === 0) return { total: 0, avg: 0, best: 0 };
    const total = studentAttempts.length;
    const avg = Math.round(studentAttempts.reduce((sum, a) => sum + a.score, 0) / total);
    const best = Math.max(...studentAttempts.map(a => a.score));
    return { total, avg, best };
  };

  const openModal = (student: Student) => {
    setSelectedStudent(student);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedStudent(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center mb-6">
          <div className="bg-blue-100 p-3 rounded-full mr-4">
            <Users className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Student Management</h2>
            <p className="text-gray-600">View and manage student performance and stats</p>
          </div>
        </div>
        {/* Search and Batch Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search students by name or email..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={batchFilter}
            onChange={e => setBatchFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Batches</option>
            {batches.map(batch => (
              <option key={batch.id} value={batch.id}>{batch.name}</option>
            ))}
          </select>
        </div>
        {/* Students Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-900">Name</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Email</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Batch</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Attempts</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Avg. Score</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Best Score</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(student => {
                const stats = getStats(student.uid);
                return (
                  <tr key={student.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900">{student.name}</td>
                    <td className="py-3 px-4 text-gray-600">{student.email}</td>
                    <td className="py-3 px-4 text-gray-600">{student.batchName || student.batchId || '-'}</td>
                    <td className="py-3 px-4 text-gray-900">{stats.total}</td>
                    <td className="py-3 px-4 text-gray-900">{stats.avg}%</td>
                    <td className="py-3 px-4 text-gray-900">{stats.best}%</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => openModal(student)}
                        className="p-1 text-blue-600 hover:bg-blue-100 rounded"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredStudents.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No students found matching your criteria.
          </div>
        )}
      </div>
      {/* Student Details Modal */}
      {showModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl relative">
            <button
              onClick={closeModal}
              className="absolute top-3 right-3 p-1 text-gray-500 hover:bg-gray-100 rounded"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <User className="w-5 h-5 mr-2 text-blue-600" />
              {selectedStudent.name} ({selectedStudent.email})
            </h3>
            <div className="mb-4">
              <span className="text-sm text-gray-600">Batch: </span>
              <span className="font-medium text-gray-900">{selectedStudent.batchName || selectedStudent.batchId || '-'}</span>
            </div>
            <div className="mb-4">
              <span className="text-sm text-gray-600">Joined: </span>
              <span className="font-medium text-gray-900">{selectedStudent.createdAt?.toDate ? selectedStudent.createdAt.toDate().toLocaleDateString() : 'Unknown'}</span>
            </div>
            <div className="mb-6">
              <h4 className="font-semibold text-gray-900 mb-2">Quiz Attempts</h4>
              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 px-3">Quiz</th>
                      <th className="text-left py-2 px-3">Subject</th>
                      <th className="text-left py-2 px-3">Score</th>
                      <th className="text-left py-2 px-3">Correct</th>
                      <th className="text-left py-2 px-3">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attempts.filter(a => a.studentId === selectedStudent.uid).map(a => (
                      <tr key={a.id} className="border-b border-gray-100">
                        <td className="py-2 px-3">{a.quizTitle}</td>
                        <td className="py-2 px-3">{a.subject}</td>
                        <td className="py-2 px-3">{a.score}%</td>
                        <td className="py-2 px-3">{a.correctAnswers}/{a.totalQuestions}</td>
                        <td className="py-2 px-3">{a.completedAt?.toDate ? a.completedAt.toDate().toLocaleDateString() : 'Unknown'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {attempts.filter(a => a.studentId === selectedStudent.uid).length === 0 && (
                  <div className="text-center py-4 text-gray-500">No quiz attempts found for this student.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentManagement; 