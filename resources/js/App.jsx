import './bootstrap';
import '@/lib/typingGuard';   // must stay first: it has to be the first window keydown listener (see the file)
import '../css/app.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import ErrorBoundary from '@/components/ErrorBoundary';
import EnvBadge from '@/components/EnvBadge';
import { DisplayProvider } from '@/hooks/useDisplay';
import UploadPage from '@/pages/UploadPage';
import PracticeHubPage from '@/pages/PracticeHubPage';
import GeneratePage from '@/pages/GeneratePage';
import LibraryPage from '@/pages/LibraryPage';
import LessonsPage from '@/pages/LessonsPage';
import LessonPackPage from '@/pages/LessonPackPage';
import PronunciationChartPage from '@/pages/PronunciationChartPage';
import PronunciationDrillPage from '@/pages/PronunciationDrillPage';
import DetPracticePage from '@/pages/DetPracticePage';
import CambridgePracticePage from '@/pages/CambridgePracticePage';
import StudentsPage from '@/pages/StudentsPage';
import StudentShell from '@/student/StudentShell';
import PlacementTestPage from '@/pages/PlacementTestPage';
import PlacementResultsPage from '@/pages/PlacementResultsPage';

// Injected by welcome.blade.php: { id, name, role, trilha, is_active } | null
const USER = typeof window !== 'undefined' ? window.__AURORA_USER__ : null;
// The public placement test (2026-12-01): no login, no app shell, whoever opens it (routes/web.php).
const PUBLIC_PLACEMENT = typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/placement';

function Home() {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <img src="/brand/aurora-logo-horizontal-white.png" alt="Aurora" className="h-20 w-auto" />
            <p className="font-display text-2xl font-semibold text-white/85 lg-shell-text">AI-powered activities for English teachers</p>
        </div>
    );
}

function TeacherApp() {
    return (
        <Layout>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/upload" element={<UploadPage />} />
                <Route path="/practice" element={<PracticeHubPage />} />
                <Route path="/generate" element={<GeneratePage />} />
                <Route path="/lessons" element={<LessonsPage />} />
                <Route path="/lessons/:trilha/:lesson" element={<LessonPackPage />} />
                <Route path="/library" element={<LibraryPage />} />
                <Route path="/students" element={<StudentsPage />} />
                <Route path="/placement-results" element={<PlacementResultsPage />} />
                <Route path="/pronunciation" element={<PronunciationChartPage />} />
                <Route path="/pronunciation/drill/:type" element={<PronunciationDrillPage />} />
                <Route path="/det/practice/:type" element={<DetPracticePage />} />
                <Route path="/cambridge/practice/:type" element={<CambridgePracticePage />} />
                <Route path="/cambridge/a2/:type" element={<CambridgePracticePage level="a2" />} />
            </Routes>
        </Layout>
    );
}

function App() {
    const isStudent = USER?.role === 'student';
    return (
        <BrowserRouter>
          <DisplayProvider>
            <EnvBadge />
            <ErrorBoundary>
                {PUBLIC_PLACEMENT ? <PlacementTestPage /> : isStudent ? <StudentShell user={USER} /> : <TeacherApp />}
            </ErrorBoundary>
          </DisplayProvider>
        </BrowserRouter>
    );
}

createRoot(document.getElementById('app')).render(<App />);
