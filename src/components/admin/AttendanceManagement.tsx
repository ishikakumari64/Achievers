import React, { useState, useEffect } from 'react';
import { Calendar, Users, CheckCircle, XCircle, Save } from 'lucide-react';
import { fetchBatches } from '../../firebase/batchSubjectUtils';
import { collection, getDocs, query, where, doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';

interface Student {
  id: string;
  uid: string;
  name: string;
  email: string;
  batchId?: string;
}

const AttendanceManagement: React.FC = () => {
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [selectedBatch, setSelectedBatch] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attendance, setAttendance] = useState<{ [studentId: string]: boolean }>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [overwriteWarning, setOverwriteWarning] = useState(false);

  useEffect(() => {
    fetchBatches().then(setBatches);
  }, []);

  useEffect(() => {
    if (selectedBatch) {
      fetchStudents(selectedBatch);
    } else {
      setStudents([]);
      setAttendance({});
    }
  }, [selectedBatch]);

  useEffect(() => {
    if (selectedBatch && date) {
      fetchAttendance(selectedBatch, date);
    } else {
      setAttendance({});
      setOverwriteWarning(false);
    }
  }, [selectedBatch, date]);

  const fetchStudents = async (batchId: string) => {
    setLoading(true);
    try {
      const studentsQuery = query(
        collection(db, 'users'),
        where('role', '==', 'student'),
        where('batchId', '==', batchId)
      );
      const snapshot = await getDocs(studentsQuery);
      const studentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Student[];
      setStudents(studentsData);
    } catch (error) {
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendance = async (batchId: string, date: string) => {
    setLoading(true);
    try {
      const docId = `${batchId}_${date}`;
      const attendanceDoc = await getDoc(doc(db, 'attendance', docId));
      if (attendanceDoc.exists()) {
        setAttendance(attendanceDoc.data().attendance || {});
        setOverwriteWarning(true);
      } else {
        // Initialize all present
        const initialAttendance: { [studentId: string]: boolean } = {};
        students.forEach(s => { initialAttendance[s.uid] = true; });
        setAttendance(initialAttendance);
        setOverwriteWarning(false);
      }
    } catch (error) {
      setAttendance({});
      setOverwriteWarning(false);
    } finally {
      setLoading(false);
    }
  };

  const handleAttendanceChange = (studentId: string, present: boolean) => {
    setAttendance(prev => ({ ...prev, [studentId]: present }));
  };

  const handleSave = async () => {
    if (!selectedBatch || !date) return;
    setSaving(true);
    try {
      const docId = `${selectedBatch}_${date}`;
      await setDoc(doc(db, 'attendance', docId), {
        batchId: selectedBatch,
        date,
        attendance,
        updatedAt: new Date()
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (error) {
      alert('Error saving attendance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center mb-6">
          <div className="bg-blue-100 p-3 rounded-full mr-4">
            <Users className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Attendance Management</h2>
            <p className="text-gray-600">Mark and save attendance for students by batch and date</p>
          </div>
        </div>
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <select
            value={selectedBatch}
            onChange={e => setSelectedBatch(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Batch</option>
            {batches.map(batch => (
              <option key={batch.id} value={batch.id}>{batch.name}</option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-400" />
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No students found for this batch.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Email</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Present</th>
                </tr>
              </thead>
              <tbody>
                {students.map(student => (
                  <tr key={student.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900">{student.name}</td>
                    <td className="py-3 px-4 text-gray-600">{student.email}</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleAttendanceChange(student.uid, !attendance[student.uid])}
                        className={`p-1 rounded ${attendance[student.uid] ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'}`}
                        title={attendance[student.uid] ? 'Present' : 'Absent'}
                      >
                        {attendance[student.uid] ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {overwriteWarning && (
          <div className="mb-4 p-3 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-800 rounded">
            Warning: Attendance for this batch and date already exists. Saving will overwrite the previous record.
          </div>
        )}
        <div className="flex justify-end mt-6">
          <button
            onClick={handleSave}
            disabled={saving || !selectedBatch || students.length === 0}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
        {success && (
          <div className="text-green-600 mt-4">Attendance saved!</div>
        )}
      </div>
    </div>
  );
};

export default AttendanceManagement; 