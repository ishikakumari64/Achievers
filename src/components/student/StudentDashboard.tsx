import React, { useState } from 'react';
import { Menu, Home, BookOpen, FileQuestion, BarChart3, X, LogOut, User, Calendar } from 'lucide-react';
import Sidebar from '../Sidebar';
import StudentHome from './StudentHome';
import ViewLectures from './ViewLectures';
import TakeQuiz from './TakeQuiz';
import MyScores from './MyScores';
import ViewAttendance from './ViewAttendance';
import { useAuth } from '../../contexts/AuthContext';

const StudentDashboard: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const { logout, userData } = useAuth();

  const menuItems = [
    {
      icon: <Home className="w-5 h-5" />,
      label: 'Dashboard',
      active: activeTab === 'dashboard',
      onClick: () => setActiveTab('dashboard')
    },
    {
      icon: <BookOpen className="w-5 h-5" />,
      label: 'View Lectures',
      active: activeTab === 'lectures',
      onClick: () => setActiveTab('lectures')
    },
    {
      icon: <FileQuestion className="w-5 h-5" />,
      label: 'Take Quiz',
      active: activeTab === 'quiz',
      onClick: () => setActiveTab('quiz')
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      label: 'My Scores',
      active: activeTab === 'scores',
      onClick: () => setActiveTab('scores')
    },
    {
      icon: <Calendar className="w-5 h-5" />,
      label: 'Attendance',
      active: activeTab === 'attendance',
      onClick: () => setActiveTab('attendance')
    }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <StudentHome setActiveTab={setActiveTab} />;
      case 'lectures':
        return <ViewLectures />;
      case 'quiz':
        return <TakeQuiz />;
      case 'scores':
        return <MyScores />;
      case 'attendance':
        return <ViewAttendance />;
      default:
        return <StudentHome setActiveTab={setActiveTab} />;
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        menuItems={menuItems}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 px-4 py-4 lg:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {menuItems.find(item => item.active)?.label || 'Dashboard'}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Student Portal
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              {/* User Info */}
              <div className="hidden md:flex items-center space-x-3 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div className="text-sm">
                  <p className="font-medium text-gray-900 dark:text-white">{userData?.name}</p>
                  <p className="text-gray-500 dark:text-gray-400">{userData?.email}</p>
                </div>
              </div>
              {/* Remove logout button from here */}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 bg-gray-50 dark:bg-gray-900">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default StudentDashboard;