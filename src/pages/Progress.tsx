
import React, { useState, useEffect } from 'react';
import PageLayout from '@/components/layout/PageLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getDailyProgress, getMonthlyProgress, ProgressData, MonthlyProgress } from '@/services/progressService';
import { format } from 'date-fns';
import { Activity, ChartBar, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

const ProgressPage = () => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dailyData, setDailyData] = useState<ProgressData[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyProgress[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<'7' | '14' | '30'>('7');
  const [hasError, setHasError] = useState<boolean>(false);
  
  useEffect(() => {
    const loadProgressData = async () => {
      setIsLoading(true);
      setHasError(false);
      try {
        const [daily, monthly] = await Promise.all([
          getDailyProgress(),
          getMonthlyProgress()
        ]);
        
        setDailyData(daily);
        setMonthlyData(monthly);
        
        if (daily.length === 0 && monthly.length === 0) {
          toast.info("No progress data found. Start completing tasks and habits to see your progress!");
        }
      } catch (error) {
        console.error('Error loading progress data:', error);
        toast.error('Failed to load progress data');
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadProgressData();
  }, []);
  
  const getFilteredDailyData = () => {
    const days = parseInt(selectedPeriod);
    if (!dailyData.length) return [];
    
    return dailyData.slice(-days).map(item => ({
      ...item,
      date: format(new Date(item.date), 'MMM dd')
    }));
  };
  
  const getMonthNames = () => {
    return monthlyData.map(item => ({
      ...item,
      month: format(new Date(item.month + '-01'), 'MMM yyyy')
    }));
  };
  
  const calculateAverages = () => {
    if (!dailyData.length) return { avgTasks: 0, avgHabits: 0 };
    
    const days = parseInt(selectedPeriod);
    const filtered = dailyData.slice(-days);
    
    const avgTasks = filtered.reduce((sum, day) => sum + day.tasks_completed, 0) / filtered.length;
    const avgHabits = filtered.reduce((sum, day) => sum + day.habits_completed, 0) / filtered.length;
    
    return {
      avgTasks: Math.round(avgTasks * 10) / 10,
      avgHabits: Math.round(avgHabits * 10) / 10
    };
  };
  
  const { avgTasks, avgHabits } = calculateAverages();
  
  // Error state rendering
  if (hasError) {
    return (
      <PageLayout>
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight">Progress</h1>
          <p className="text-muted-foreground">Visualize your progress and achievements.</p>
        </div>
        
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-10">
            <p className="text-lg mb-2">Unable to load progress data</p>
            <p className="text-muted-foreground mb-4">There was an error retrieving your progress information.</p>
            <button 
              className="bg-primary text-primary-foreground px-4 py-2 rounded hover:bg-primary/90"
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }
  
  return (
    <PageLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Progress</h1>
        <p className="text-muted-foreground">Track your task and habit completion stats.</p>
      </div>
      
      <Tabs defaultValue="daily" className="space-y-4">
        <TabsList className="mb-4">
          <TabsTrigger value="daily" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            <span>Daily Progress</span>
          </TabsTrigger>
          <TabsTrigger value="monthly" className="flex items-center gap-2">
            <ChartBar className="h-4 w-4" />
            <span>Monthly Overview</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="daily" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Tasks</CardTitle>
                <CardDescription>Average daily completed tasks</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-12 w-full" />
                ) : (
                  <div className="text-3xl font-bold">{avgTasks}</div>
                )}
              </CardContent>
            </Card>
            
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Habits</CardTitle>
                <CardDescription>Average daily completed habits</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-12 w-full" />
                ) : (
                  <div className="text-3xl font-bold">{avgHabits}</div>
                )}
              </CardContent>
            </Card>
          </div>
          
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle>Daily Progress Summary</CardTitle>
              <CardDescription>Your recent completion statistics</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-[200px] w-full" />
              ) : getFilteredDailyData().length > 0 ? (
                <div className="border rounded-md overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Tasks</TableHead>
                        <TableHead className="text-right">Habits</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getFilteredDailyData().map((day) => (
                        <TableRow key={day.date}>
                          <TableCell className="font-medium">{day.date}</TableCell>
                          <TableCell className="text-right">{day.tasks_completed}</TableCell>
                          <TableCell className="text-right">{day.habits_completed}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[200px]">
                  <TrendingUp className="h-12 w-12 text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">No daily progress data yet</p>
                  <p className="text-sm text-muted-foreground">Complete tasks and habits to see your progress</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="monthly" className="space-y-4">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle>Monthly Details</CardTitle>
              <CardDescription>Detailed monthly statistics</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-[200px] w-full" />
              ) : monthlyData.length > 0 ? (
                <div className="border rounded-md overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month</TableHead>
                        <TableHead className="text-right">Total Tasks</TableHead>
                        <TableHead className="text-right">Total Habits</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getMonthNames().map((month) => (
                        <TableRow key={month.month}>
                          <TableCell className="font-medium">{month.month}</TableCell>
                          <TableCell className="text-right">{month.total_tasks}</TableCell>
                          <TableCell className="text-right">{month.total_habits}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10">
                  <TrendingUp className="h-12 w-12 text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">No monthly data available yet</p>
                  <p className="text-sm text-muted-foreground">Keep completing tasks and habits to see monthly stats</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
};

export default ProgressPage;
