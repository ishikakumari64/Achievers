import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, BookOpen, FileQuestion, Calendar } from 'lucide-react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase/config';

const Analytics: React.FC = () => {
  const [analytics, setAnalytics] = useState({
    userGrowth: [],
    quizPerformance: [],
    subjectPopularity: [],
    monthlyActivity: []
  });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      // Get all users for growth analysis
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const users = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Get all quiz attempts for performance analysis
      const attemptsSnapshot = await getDocs(collection(db, 'quizAttempts'));
      const attempts = attemptsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Get all lectures for subject analysis
      const lecturesSnapshot = await getDocs(collection(db, 'lectures'));
      const lectures = lecturesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Process user growth data
      const userGrowthData = processUserGrowth(users);
      
      // Process quiz performance data
      const quizPerformanceData = processQuizPerformance(attempts);
      
      // Process subject popularity
      const subjectPopularityData = processSubjectPopularity(lectures, attempts);
      
      // Process monthly activity
      const monthlyActivityData = processMonthlyActivity(attempts);

      setAnalytics({
        userGrowth: userGrowthData,
        quizPerformance: quizPerformanceData,
        subjectPopularity: subjectPopularityData,
        monthlyActivity: monthlyActivityData
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const processUserGrowth = (users: any[]) => {
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      return date.toISOString().split('T')[0];
    }).reverse();

    return last30Days.map(date => {
      const count = users.filter(user => {
        if (user.createdAt?.toDate) {
          const userDate = user.createdAt.toDate().toISOString().split('T')[0];
          return userDate <= date;
        }
        return false;
      }).length;

      return { date, count };
    });
  };

  const processQuizPerformance = (attempts: any[]) => {
    const scoreRanges = [
      { range: '90-100%', min: 90, max: 100 },
      { range: '80-89%', min: 80, max: 89 },
      { range: '70-79%', min: 70, max: 79 },
      { range: '60-69%', min: 60, max: 69 },
      { range: 'Below 60%', min: 0, max: 59 }
    ];

    return scoreRanges.map(range => {
      const count = attempts.filter(attempt => 
        attempt.score >= range.min && attempt.score <= range.max
      ).length;
      
      return { range: range.range, count };
    });
  };

  const processSubjectPopularity = (lectures: any[], attempts: any[]) => {
    const subjects = [...new Set([
      ...lectures.map(lecture => lecture.subject),
      ...attempts.map(attempt => attempt.subject)
    ])];

    return subjects.map(subject => {
      const lectureCount = lectures.filter(lecture => lecture.subject === subject).length;
      const attemptCount = attempts.filter(attempt => attempt.subject === subject).length;
      
      return { 
        subject, 
        lectures: lectureCount, 
        attempts: attemptCount,
        total: lectureCount + attemptCount
      };
    }).sort((a, b) => b.total - a.total);
  };

  const processMonthlyActivity = (attempts: any[]) => {
    const last6Months = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      return {
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        monthKey: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      };
    }).reverse();

    return last6Months.map(({ month, monthKey }) => {
      const count = attempts.filter(attempt => {
        if (attempt.completedAt?.toDate) {
          const attemptDate = attempt.completedAt.toDate();
          const attemptKey = `${attemptDate.getFullYear()}-${String(attemptDate.getMonth() + 1).padStart(2, '0')}`;
          return attemptKey === monthKey;
        }
        return false;
      }).length;

      return { month, count };
    });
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
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <div className="bg-purple-100 p-3 rounded-full mr-4">
              <BarChart3 className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Platform Analytics</h2>
              <p className="text-gray-600">Comprehensive insights into platform usage and performance</p>
            </div>
          </div>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Growth Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
            User Growth (Last 30 Days)
          </h3>
          <div className="h-64 flex items-end justify-between space-x-1">
            {analytics.userGrowth.slice(-10).map((data, index) => (
              <div key={index} className="flex flex-col items-center flex-1">
                <div
                  className="bg-blue-500 w-full rounded-t"
                  style={{
                    height: `${Math.max((data.count / Math.max(...analytics.userGrowth.map(d => d.count))) * 200, 4)}px`
                  }}
                />
                <span className="text-xs text-gray-500 mt-2 transform -rotate-45">
                  {new Date(data.date).getDate()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Quiz Performance Distribution */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <FileQuestion className="w-5 h-5 mr-2 text-green-600" />
            Quiz Score Distribution
          </h3>
          <div className="space-y-3">
            {analytics.quizPerformance.map((data, index) => (
              <div key={index} className="flex items-center">
                <span className="w-20 text-sm text-gray-600">{data.range}</span>
                <div className="flex-1 mx-3 bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-green-500 h-4 rounded-full"
                    style={{
                      width: `${Math.max((data.count / Math.max(...analytics.quizPerformance.map(d => d.count))) * 100, 2)}%`
                    }}
                  />
                </div>
                <span className="w-8 text-sm text-gray-900 font-medium">{data.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Subject Popularity */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <BookOpen className="w-5 h-5 mr-2 text-purple-600" />
            Subject Popularity
          </h3>
          <div className="space-y-3">
            {analytics.subjectPopularity.slice(0, 5).map((data, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-sm text-gray-900 font-medium">{data.subject}</span>
                <div className="flex items-center space-x-4">
                  <span className="text-xs text-blue-600">{data.lectures} lectures</span>
                  <span className="text-xs text-green-600">{data.attempts} attempts</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Activity */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Calendar className="w-5 h-5 mr-2 text-orange-600" />
            Monthly Quiz Activity
          </h3>
          <div className="h-48 flex items-end justify-between space-x-2">
            {analytics.monthlyActivity.map((data, index) => (
              <div key={index} className="flex flex-col items-center flex-1">
                <div
                  className="bg-orange-500 w-full rounded-t"
                  style={{
                    height: `${Math.max((data.count / Math.max(...analytics.monthlyActivity.map(d => d.count))) * 150, 4)}px`
                  }}
                />
                <span className="text-xs text-gray-500 mt-2 text-center">
                  {data.month}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
          <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">
            {analytics.userGrowth[analytics.userGrowth.length - 1]?.count || 0}
          </p>
          <p className="text-sm text-gray-600">Total Users</p>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
          <FileQuestion className="w-8 h-8 text-green-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">
            {analytics.quizPerformance.reduce((sum, item) => sum + item.count, 0)}
          </p>
          <p className="text-sm text-gray-600">Quiz Attempts</p>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
          <BookOpen className="w-8 h-8 text-purple-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">
            {analytics.subjectPopularity.reduce((sum, item) => sum + item.lectures, 0)}
          </p>
          <p className="text-sm text-gray-600">Total Lectures</p>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
          <TrendingUp className="w-8 h-8 text-orange-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-900">
            {Math.round(
              analytics.quizPerformance.reduce((sum, item, index) => {
                const midpoint = index === 0 ? 95 : index === 1 ? 84.5 : index === 2 ? 74.5 : index === 3 ? 64.5 : 30;
                return sum + (item.count * midpoint);
              }, 0) / Math.max(analytics.quizPerformance.reduce((sum, item) => sum + item.count, 0), 1)
            )}%
          </p>
          <p className="text-sm text-gray-600">Avg Quiz Score</p>
        </div>
      </div>
    </div>
  );
};

export default Analytics;