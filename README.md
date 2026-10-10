# EducationHub - Comprehensive Learning Management System

A modern, role-based learning management system built with React, TypeScript, Firebase, and Tailwind CSS. This platform provides a complete solution for educational institutions with separate interfaces for administrators, teachers, and students.

##  Features Overview

###  Authentication & User Management
- **Firebase Authentication** with email/password
- **Role-based access control** (Admin, Teacher, Student)
- **Account verification system** - Students must be verified by administrators before accessing content
- **Password reset functionality**
- **User registration with batch/class assignment**
- **Secure user data management** with Firestore

###  Admin Dashboard Features
- **User Management**
  - View all users with filtering (role, verification status)
  - Edit user details (name, role, verification status)
  - Delete user accounts
  - Bulk verification controls
  - Search users by name or email
  
- **Analytics & Reporting**
  - System-wide statistics dashboard
  - User activity tracking
  - Quiz performance analytics
  - Lecture engagement metrics
  - Real-time data visualization

- **System Settings**
  - Configure quiz attempt limits
  - Set default time limits for quizzes
  - Manage registration settings
  - Email verification preferences
  - Auto-verification controls

- **Batch & Subject Management**
  - Create and manage class/batch categories
  - Add and organize subjects
  - Assign students to specific batches
  - Bulk operations for content organization

### Teacher Dashboard Features
- **Lecture Management**
  - Upload video lectures with YouTube integration
  - Organize content by batch and subject
  - Edit lecture details and descriptions
  - Delete and manage existing lectures
  - Video playback controls and embedding

- **Quiz Creation & Management**
  - Create interactive multiple-choice quizzes
  - Set time limits (5-180 minutes)
  - Configure attempt limits (1-10 attempts)
  - Assign quizzes to specific batches/subjects
  - Question bank with multiple options
  - Automatic scoring system

- **Content Overview**
  - View all uploaded lectures and created quizzes
  - Edit existing content
  - Monitor quiz performance and results
  - Student attempt tracking
  - Performance analytics per quiz

- **Student Progress Tracking**
  - View quiz results and scores
  - Track student engagement
  - Monitor completion rates
  - Export performance data

### Student Dashboard Features
- **Video Learning**
  - Access lecture videos with embedded YouTube player
  - Custom video controls (rewind/forward 10 seconds)
  - Filter content by subject
  - Search functionality for lectures
  - Responsive video player with optimized controls

- **Interactive Quizzing**
  - Take timed quizzes with real-time countdown
  - Multiple-choice questions with immediate feedback
  - Progress tracking during quiz attempts
  - Automatic submission when time expires
  - Score calculation and performance feedback

- **Performance Tracking**
  - View quiz scores and attempt history
  - Track progress over time
  - Performance analytics and insights
  - Subject-wise performance breakdown

- **Personalized Dashboard**
  - Overview of available content
  - Recent activity tracking
  - Upcoming assignments and deadlines
  - Progress statistics

##  Technical Stack

- **Frontend**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and building
- **Styling**: Tailwind CSS for modern, responsive design
- **Database**: Firebase Firestore for real-time data
- **Authentication**: Firebase Auth with email/password
- **Video Integration**: React-YouTube for embedded video playback
- **Icons**: Lucide React for modern iconography
- **Routing**: React Router DOM for navigation

## Key Features in Detail

### Video Learning Platform
- **YouTube Integration**: Seamless embedding of educational videos
- **Custom Controls**: Enhanced playback with rewind/forward buttons
- **Responsive Design**: Optimized viewing on all devices
- **Content Organization**: Filter by subject and batch
- **Search Functionality**: Find lectures quickly

### Advanced Quiz System
- **Timed Assessments**: Configurable time limits with real-time countdown
- **Attempt Limits**: Prevent unlimited retakes with customizable limits
- **Auto-Submission**: Automatic submission when time expires
- **Progress Indicators**: Visual progress bars during quiz attempts
- **Immediate Feedback**: Instant score calculation and detailed results

### User Verification System
- **Admin Control**: Only verified students can access content
- **Batch Assignment**: Students are assigned to specific classes/batches
- **Role Management**: Clear separation of admin, teacher, and student roles
- **Security**: Robust access control and data protection

### Real-time Analytics
- **Live Dashboards**: Real-time updates of user activity and performance
- **Performance Metrics**: Comprehensive tracking of learning progress
- **System Health**: Monitor platform usage and engagement
- **Export Capabilities**: Download reports and analytics data

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn package manager
- Firebase project with Firestore and Authentication enabled

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Gacky1/EducationHub.git
   cd EducationHub
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com)
   - Enable Authentication (Email/Password)
   - Enable Firestore Database
   - Copy your Firebase config to `src/firebase/config.ts`

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Build for production**
   ```bash
   npm run build
   ```

## Configuration

### Firebase Setup
Ensure your Firebase project has the following collections:
- `users` - User profiles and roles
- `lectures` - Video lecture content
- `quizzes` - Quiz questions and settings
- `quizAttempts` - Student quiz submissions
- `batches` - Class/batch information
- `subjects` - Subject categories
- `system` - System-wide settings

### Environment Variables
Configure your Firebase credentials in `src/firebase/config.ts`:
```typescript
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "your-app-id"
};
```

## User Roles & Permissions

### Administrator
- Full system access and control
- User management and verification
- System settings configuration
- Analytics and reporting
- Batch and subject management

### Teacher
- Content creation and management
- Quiz development and grading
- Student progress monitoring
- Course material organization

### Student
- Access to verified content only
- Quiz participation and tracking
- Progress monitoring
- Learning analytics

## Security Features

- **Firebase Authentication**: Secure user authentication
- **Role-based Access Control**: Proper permission management
- **Data Validation**: Input sanitization and validation
- **Secure Routes**: Protected routes based on user roles
- **Real-time Security Rules**: Firestore security rules implementation

## Analytics & Reporting

- **User Activity Tracking**: Monitor login patterns and engagement
- **Quiz Performance Analytics**: Detailed quiz statistics and trends
- **Content Engagement**: Track video views and completion rates
- **System Health Monitoring**: Platform usage and performance metrics

## Design Features

- **Modern UI/UX**: Clean, intuitive interface design
- **Responsive Layout**: Mobile-first design approach
- **Accessibility**: WCAG compliance and keyboard navigation
- **Dark/Light Theme**: User preference support (future enhancement)
- **Loading States**: Smooth user experience with proper loading indicators

## Deployment

The application can be deployed to various platforms:

- **Vercel**: Automatic deployments with GitHub integration
- **Netlify**: Simple drag-and-drop deployment
- **Firebase Hosting**: Seamless integration with Firebase backend
- **Traditional Web Servers**: Build and deploy static files

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Firebase for backend infrastructure
- React team for the excellent framework
- Tailwind CSS for styling utilities
- Lucide React for beautiful icons
- YouTube for video integration capabilities

---

**EducationHub** - Empowering education through technology 
