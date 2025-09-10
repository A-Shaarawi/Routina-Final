
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getDailyProgress, ProgressData } from '@/services/progressService';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

// Extended type to include the name property
interface ExtendedProgressData extends ProgressData {
  name?: string;
}

const ProgressChart = () => {
  const [progressData, setProgressData] = useState<ExtendedProgressData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const data = await getDailyProgress();
        // Get last 7 days of data or fill with empty data if needed
        const last7Days = getLast7DaysData(data);
        setProgressData(last7Days);
        setHasError(false);
      } catch (error) {
        console.error("Error fetching progress data:", error);
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Function to get last 7 days data, filling in any missing days
  const getLast7DaysData = (data: ProgressData[]): ExtendedProgressData[] => {
    const result: ProgressData[] = [];
    const today = new Date();
    
    // Create array of the last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateString = date.toISOString().split('T')[0];
      
      // Find existing data for this date or create empty data
      const existingData = data.find(d => d.date === dateString);
      if (existingData) {
        result.push(existingData);
      } else {
        result.push({
          date: dateString,
          tasks_completed: 0,
          habits_completed: 0
        });
      }
    }
    
    // Format the dates to day names for display and return with the name property
    return result.map(item => ({
      ...item,
      name: format(new Date(item.date), 'EEE')
    }));
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <CardTitle className="text-lg font-medium">Weekly Progress</CardTitle>
        <CardDescription>Your habit completion this week</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {isLoading ? (
          <Skeleton className="h-[200px] w-full" />
        ) : hasError ? (
          <div className="flex flex-col items-center justify-center h-[200px]">
            <p className="text-sm text-muted-foreground mb-2">Unable to load progress data</p>
            <button 
              className="text-xs bg-primary/10 text-primary px-3 py-1 rounded-md hover:bg-primary/20"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        ) : progressData.some(item => item.tasks_completed > 0 || item.habits_completed > 0) ? (
          <div className="border rounded-md overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Day</TableHead>
                  <TableHead className="text-right">Tasks</TableHead>
                  <TableHead className="text-right">Habits</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {progressData.map((item) => (
                  <TableRow key={item.date}>
                    <TableCell>{item.name || format(new Date(item.date), 'EEE')}</TableCell>
                    <TableCell className="text-right">{item.tasks_completed}</TableCell>
                    <TableCell className="text-right">{item.habits_completed}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-[200px] text-center">
            <TrendingUp className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No progress data yet</p>
            <p className="text-xs text-muted-foreground">Complete tasks and habits to see your progress</p>
          </div>
        )}
        <a
          href="/progress"
          className="block text-sm text-primary hover:underline text-center mt-4"
        >
          View detailed analytics
        </a>
      </CardContent>
    </Card>
  );
};

export default ProgressChart;
