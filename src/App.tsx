import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AdminDashboard } from './components/AdminDashboard';
import { LoginPage, RegisterPage } from './components/AuthPages';
import { ContactView } from './components/ContactView';
import { HomePage } from './components/HomePage';
import { LogoutConfirmModal } from './components/LogoutConfirmModal';
import { TicketDetailModal } from './components/TicketDetailModal';
import { ToastContainer } from './components/ToastContainer';
import { TutorialView } from './components/TutorialView';
import { UserDashboard } from './components/UserDashboard';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        return {
          hasError: true,
          message: `เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล (${parsed.operationType ?? 'read'}): ${parsed.error}`,
        };
      }
    } catch {
      // Fall back to generic Thai error message
    }
    return {
      hasError: true,
      message: error.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณารีเฟรชหน้าเว็บ',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120] p-6 text-slate-900 dark:text-slate-100">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
            <h1 className="font-display text-xl font-bold">ไม่สามารถโหลดข้อมูลได้</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold cursor-pointer"
            >
              รีเฟรชหน้าเว็บ
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppRouter() {
  const { page, currentUser } = useApp();

  const renderPage = () => {
    switch (page) {
      case 'login':
        return <LoginPage />;
      case 'register':
        return <RegisterPage />;
      case 'tutorial':
        return <TutorialView />;
      case 'contact':
        return <ContactView />;
      case 'admin_dashboard':
        return currentUser?.role === 'admin' ? <AdminDashboard /> : <LoginPage />;
      case 'user_dashboard':
        return currentUser ? (
          currentUser.role === 'admin' ? (
            <AdminDashboard />
          ) : (
            <UserDashboard />
          )
        ) : (
          <LoginPage />
        );
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return (
    <>
      {renderPage()}
      <TicketDetailModal />
      <LogoutConfirmModal />
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
