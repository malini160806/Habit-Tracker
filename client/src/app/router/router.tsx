import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '../layout/AppLayout'
import { CardSkeleton } from '@/components/ui/Skeleton'
import { RootRedirect } from './RootRedirect'
import { OnboardingGate } from './OnboardingGate'
import { ChunkErrorBoundary } from './ChunkErrorBoundary'

const AuthPage = lazy(() => import('@/features/auth/AuthPage').then((m) => ({ default: m.AuthPage })))
const DemoEntry = lazy(() => import('@/features/demo/DemoEntry'))
const PrivacyPage = lazy(() => import('@/features/legal/PrivacyPage'))
const TermsPage = lazy(() => import('@/features/legal/TermsPage'))
const NotFoundPage = lazy(() => import('@/features/legal/NotFoundPage'))

const TodayPage = lazy(() => import('@/features/dashboard/TodayPage'))
const WeekPage = lazy(() => import('@/features/calendar/WeekPage'))
const CalendarPage = lazy(() => import('@/features/calendar/CalendarPage'))
const AnnualOverviewPage = lazy(() => import('@/features/goals/AnnualOverviewPage'))
const TasksPage = lazy(() => import('@/features/tasks/TasksPage'))
const HabitsPage = lazy(() => import('@/features/habits/HabitsPage'))
const FocusPage = lazy(() => import('@/features/focus/FocusPage'))
const GoalsPage = lazy(() => import('@/features/goals/GoalsPage'))
const ProjectsPage = lazy(() => import('@/features/projects/ProjectsPage'))
const GardenPage = lazy(() => import('@/features/garden/GardenPage'))
const ForestPage = lazy(() => import('@/features/forest/ForestPage'))
const BookshelfPage = lazy(() => import('@/features/bookshelf/BookshelfPage'))
const LearningPage = lazy(() => import('@/features/learning/LearningPage'))
const JournalPage = lazy(() => import('@/features/journal/JournalPage'))
const VisionBoardPage = lazy(() => import('@/features/visionboard/VisionBoardPage'))
const HealthPage = lazy(() => import('@/features/wellness/HealthPage'))
const MoodPage = lazy(() => import('@/features/mood/MoodPage'))
const MeditationPage = lazy(() => import('@/features/focus/MeditationPage'))
const SleepPage = lazy(() => import('@/features/wellness/SleepPage'))
const DsaPage = lazy(() => import('@/features/dsa/DsaPage'))
const PlacementPage = lazy(() => import('@/features/placement/PlacementPage'))
const FreelancingPage = lazy(() => import('@/features/freelance/FreelancingPage'))
const FinancePage = lazy(() => import('@/features/finance/FinancePage'))
const NotesPage = lazy(() => import('@/features/notes/NotesPage'))
const AnalyticsPage = lazy(() => import('@/features/analytics/AnalyticsPage'))
const AchievementsPage = lazy(() => import('@/features/achievements/AchievementsPage'))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'))
const OnboardingPage = lazy(() => import('@/features/onboarding/OnboardingPage'))
const DynamicModulePage = lazy(() => import('@/features/moduleBuilder/DynamicModulePage'))

function PageFallback() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <CardSkeleton />
      <CardSkeleton />
    </div>
  )
}

export function AppRouter() {
  return (
    <ChunkErrorBoundary>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/register" element={<AuthPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/demo" element={<DemoEntry />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route element={<OnboardingGate />}>
            <Route element={<AppLayout />}>
              <Route path="/today" element={<TodayPage />} />
              <Route path="/week" element={<WeekPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/annual" element={<AnnualOverviewPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/habits" element={<HabitsPage />} />
              <Route path="/focus" element={<FocusPage />} />
              <Route path="/goals" element={<GoalsPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/garden" element={<GardenPage />} />
              <Route path="/forest" element={<ForestPage />} />
              <Route path="/bookshelf" element={<BookshelfPage />} />
              <Route path="/learning" element={<LearningPage />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/vision-board" element={<VisionBoardPage />} />
              <Route path="/health" element={<HealthPage />} />
              <Route path="/mood" element={<MoodPage />} />
              <Route path="/meditation" element={<MeditationPage />} />
              <Route path="/sleep" element={<SleepPage />} />
              <Route path="/dsa" element={<DsaPage />} />
              <Route path="/placement" element={<PlacementPage />} />
              {/* Skill Development used to be a separate page over the same underlying
                  learningTracks data as Learning — now fully consolidated there
                  (see LearningPage.tsx's one-time reconciliation effect). */}
              <Route path="/skills" element={<Navigate to="/learning" replace />} />
              <Route path="/freelancing" element={<FreelancingPage />} />
              <Route path="/finance" element={<FinancePage />} />
              <Route path="/notes" element={<NotesPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/achievements" element={<AchievementsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/m/:moduleId" element={<DynamicModulePage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ChunkErrorBoundary>
  )
}
