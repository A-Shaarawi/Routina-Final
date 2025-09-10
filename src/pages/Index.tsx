
import React, { useState, useEffect } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import PageLayout from '@/components/layout/PageLayout';
import HabitTracker from '@/components/dashboard/HabitTracker';
import TaskList from '@/components/dashboard/TaskList';
import QuickNote from '@/components/dashboard/QuickNote';
import StreakCard from '@/components/dashboard/StreakCard';
import CalendarWidget from '@/components/dashboard/CalendarWidget';
import ProgressChart from '@/components/dashboard/ProgressChart';
import { getUserStreakInfo } from '@/services/habitService';
import { Skeleton } from '@/components/ui/skeleton';

const Index = () => {
  const [streakInfo, setStreakInfo] = useState({
    currentStreak: 0,
    longestStreak: 0,
    weeklyProgress: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStreakInfo = async () => {
      try {
        const info = await getUserStreakInfo();
        setStreakInfo(info);
      } catch (error) {
        console.error('Error fetching streak info:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStreakInfo();
  }, []);

  return (
    <PageLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-muted-foreground">Here's an overview of your progress today.</p>
      </div>
      
      {/* First row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {loading ? (
          <Skeleton className="h-[200px] w-full" />
        ) : (
          <StreakCard 
            currentStreak={streakInfo.currentStreak} 
            longestStreak={streakInfo.longestStreak} 
            weeklyProgress={streakInfo.weeklyProgress}
          />
        )}
        <div className="md:col-span-2">
          <ProgressChart />
        </div>
      </div>

      {/* Second row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <HabitTracker />
        </div>
        <div className="lg:col-span-1">
          <TaskList />
        </div>
        <div className="lg:col-span-1">
          <div className="grid grid-cols-1 gap-6">
            <QuickNote />
            <CalendarWidget />
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default Index;
