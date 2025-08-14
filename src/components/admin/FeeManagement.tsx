import React, { useState, useEffect } from 'react';
import { Users, Search, Edit, CheckCircle, Calendar, AlertTriangle, Save, X } from 'lucide-react';
import { collection, getDocs, doc, updateDoc, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase/config';

interface StudentFee {
  id: string;
  uid: string;
  name: string;
  email: string;
  batchId?: string;
  batchName?: string;
  totalFee?: number;
  paidFee?: number;
  nextInstallment?: any; // Firestore Timestamp or null
}

const FeeManagement: React.FC = () => {
  const [students, setStudents] = useState<StudentFee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<StudentFee>>({});
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  // Move these above filteredStudents
  const getRemainingFee = (student: StudentFee) => {
    const total = Number(student.totalFee) || 0;
    const paid = Number(student.paidFee) || 0;
    return Math.max(total - paid, 0);
  };

  const isInstallmentSoon = (student: StudentFee) => {
    if (!student.nextInstallment) return false;
    const date = student.nextInstallment.toDate ? student.nextInstallment.toDate() : new Date(student.nextInstallment);
    const now = new Date();
    const diff = (date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 15;
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase());
    const remaining = getRemainingFee(student);
    const soon = isInstallmentSoon(student);
    let matchesStatus = true;
    if (statusFilter === 'due') matchesStatus = soon;
    if (statusFilter === 'paid') matchesStatus = remaining === 0;
    if (statusFilter === 'remaining') matchesStatus = remaining > 0;
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'), orderBy('createdAt', 'desc'));
      const studentsSnapshot = await getDocs(studentsQuery);
      const studentsData = studentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as StudentFee[];
      setStudents(studentsData);
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (student: StudentFee) => {
    setEditingId(student.id);
    setEditData({
      totalFee: student.totalFee ?? 0,
      paidFee: student.paidFee ?? 0,
      nextInstallment: student.nextInstallment ? (student.nextInstallment.toDate ? student.nextInstallment.toDate().toISOString().slice(0, 10) : student.nextInstallment) : ''
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditData({});
  };

  const saveEdit = async (student: StudentFee) => {
    setSaving(true);
    try {
      const docRef = doc(db, 'users', student.id);
      const updatePayload: any = {
        totalFee: Number(editData.totalFee) || 0,
        paidFee: Number(editData.paidFee) || 0,
        nextInstallment: editData.nextInstallment ? new Date(editData.nextInstallment) : null
      };
      await updateDoc(docRef, updatePayload);
      setStudents(students.map(s =>
        s.id === student.id ? { ...s, ...updatePayload } : s
      ));
      setEditingId(null);
      setEditData({});
    } catch (error) {
      console.error('Error updating fee info:', error);
    } finally {
      setSaving(false);
    }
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
            <h2 className="text-xl font-semibold text-gray-900">Fee Management</h2>
            <p className="text-gray-600">Manage student fees, installments, and alerts</p>
          </div>
        </div>
        {/* Search */}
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
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All</option>
            <option value="due">Due Soon</option>
            <option value="paid">Fully Paid</option>
            <option value="remaining">Remaining</option>
          </select>
        </div>
        {/* Students Fee Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-900">Name</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Email</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Batch</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Total Fee</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Paid Fee</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Remaining</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Next Installment</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Alert</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Status</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(student => {
                const isEditing = editingId === student.id;
                const remaining = getRemainingFee(student);
                const soon = isInstallmentSoon(student);
                return (
                  <tr key={student.id} className={`border-b border-gray-100 hover:bg-gray-50 ${soon ? 'bg-yellow-50' : ''}`}>
                    <td className="py-3 px-4 font-medium text-gray-900">{student.name}</td>
                    <td className="py-3 px-4 text-gray-600">{student.email}</td>
                    <td className="py-3 px-4 text-gray-600">{student.batchName || student.batchId || '-'}</td>
                    <td className="py-3 px-4 text-gray-900">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editData.totalFee ?? ''}
                          onChange={e => setEditData({ ...editData, totalFee: e.target.value })}
                          className="w-24 px-2 py-1 border border-gray-300 rounded"
                        />
                      ) : (
                        student.totalFee ?? '-'
                      )}
                    </td>
                    <td className="py-3 px-4 text-gray-900">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editData.paidFee ?? ''}
                          onChange={e => setEditData({ ...editData, paidFee: e.target.value })}
                          className="w-24 px-2 py-1 border border-gray-300 rounded"
                        />
                      ) : (
                        student.paidFee ?? '-'
                      )}
                    </td>
                    <td className="py-3 px-4 text-gray-900">{remaining}</td>
                    <td className="py-3 px-4 text-gray-900">
                      {isEditing ? (
                        <input
                          type="date"
                          value={editData.nextInstallment ?? ''}
                          onChange={e => setEditData({ ...editData, nextInstallment: e.target.value })}
                          className="w-36 px-2 py-1 border border-gray-300 rounded"
                        />
                      ) : (
                        student.nextInstallment?.toDate ? student.nextInstallment.toDate().toLocaleDateString() : student.nextInstallment ? new Date(student.nextInstallment).toLocaleDateString() : '-'
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {soon && (
                        <span className="flex items-center text-yellow-700 font-medium"><AlertTriangle className="w-4 h-4 mr-1" /> Due Soon</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {remaining === 0 ? (
                        <span className="text-green-700 font-medium">Fully Paid</span>
                      ) : (
                        <span className="text-yellow-700 font-medium">Remaining</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => saveEdit(student)}
                            disabled={saving}
                            className="p-1 text-green-600 hover:bg-green-100 rounded"
                            title="Save"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="p-1 text-gray-600 hover:bg-gray-100 rounded"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startEdit(student)}
                          className="p-1 text-blue-600 hover:bg-blue-100 rounded"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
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
    </div>
  );
};

export default FeeManagement; 