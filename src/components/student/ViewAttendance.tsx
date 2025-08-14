import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, CheckCircle, XCircle } from 'lucide-react';

interface AttendanceRecord {
  date: string;
  present: boolean;
}

const ViewAttendance: React.FC = () => {
  const { userData } = useAuth();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttendance = async () => {
      if (!userData?.batchId || !userData?.uid) return;
      setLoading(true);
      try {
        const attendanceQuery = query(
          collection(db, 'attendance'),
          where('batchId', '==', userData.batchId)
        );
        const snapshot = await getDocs(attendanceQuery);
        const records: AttendanceRecord[] = [];
        snapshot.forEach(docSnap => {
          const data = docSnap.data();
          if (data.attendance && data.date) {
            const present = data.attendance[userData.uid];
            if (present !== undefined) {
              records.push({ date: data.date, present });
            }
          }
        });
        // Sort by date descending
        records.sort((a, b) => b.date.localeCompare(a.date));
        setAttendance(records);
      } catch (error) {
        setAttendance([]);
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
  }, [userData]);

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
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center mb-6">
        <div className="bg-blue-100 p-3 rounded-full mr-4">
          <Calendar className="w-6 h-6 text-blue-600" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">My Attendance</h2>
          <p className="text-gray-600 dark:text-gray-400">View your attendance records by date</p>
        </div>
      </div>
      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : attendance.length === 0 ? (
        <div className="text-center py-8 text-gray-500">No attendance records found.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Date</th>
                <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Status</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((rec, idx) => (
                <tr key={idx} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{rec.date}</td>
                  <td className="py-3 px-4">
                    {rec.present ? (
                      <span className="flex items-center text-green-600 dark:text-green-400 font-medium"><CheckCircle className="w-5 h-5 mr-1" /> Present</span>
                    ) : (
                      <span className="flex items-center text-red-600 dark:text-red-400 font-medium"><XCircle className="w-5 h-5 mr-1" /> Absent</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ViewAttendance; 