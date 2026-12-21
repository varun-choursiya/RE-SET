import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { TodayPage } from '@/features/today/TodayPage';
import { RoutinePage } from '@/features/routine/RoutinePage';
import { HabitsPage } from '@/features/habits/HabitsPage';
import { FitnessPage } from '@/features/fitness/FitnessPage';
import { GrowthPage } from '@/features/growth/GrowthPage';
import { InsightsPage } from '@/features/insights/InsightsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<TodayPage />} />
        <Route path="/routine" element={<RoutinePage />} />
        <Route path="/habits" element={<HabitsPage />} />
        <Route path="/fitness" element={<FitnessPage />} />
        <Route path="/growth" element={<GrowthPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
