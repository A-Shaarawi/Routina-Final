
import { supabase } from '@/integrations/supabase/client';

export interface ProgressData {
  date: string;
  tasks_completed: number;
  habits_completed: number;
}

export interface MonthlyProgress {
  month: string;
  average_completion: number;
  total_tasks: number;
  total_habits: number;
}

// Get daily progress for the last 30 days
export const getDailyProgress = async (): Promise<ProgressData[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // Get habit completions for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const dateString = thirtyDaysAgo.toISOString().split('T')[0];
    
    const { data: habitData, error: habitError } = await supabase
      .from('habit_completions')
      .select('completed_date, habit_id')
      .eq('user_id', user.id)
      .gte('completed_date', dateString)
      .order('completed_date');
    
    if (habitError) {
      console.error('Error fetching habit data:', habitError);
      throw habitError;
    }

    // Get task completions for the last 30 days
    const { data: taskData, error: taskError } = await supabase
      .from('tasks')
      .select('created_at, completed')
      .eq('user_id', user.id)
      .eq('completed', true)
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at');
    
    if (taskError) {
      console.error('Error fetching task data:', taskError);
      throw taskError;
    }

    // Process data by date
    const progressByDate: Record<string, ProgressData> = {};
    
    // Process habit completions
    habitData.forEach(item => {
      const date = item.completed_date;
      if (!progressByDate[date]) {
        progressByDate[date] = {
          date,
          tasks_completed: 0,
          habits_completed: 0
        };
      }
      progressByDate[date].habits_completed += 1;
    });
    
    // Process task completions
    taskData.forEach(item => {
      const date = new Date(item.created_at).toISOString().split('T')[0];
      if (!progressByDate[date]) {
        progressByDate[date] = {
          date,
          tasks_completed: 0,
          habits_completed: 0
        };
      }
      progressByDate[date].tasks_completed += 1;
    });
    
    // Convert to array
    const result = Object.values(progressByDate);
    
    // Sort by date
    return result.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  } catch (error) {
    console.error('Error in getDailyProgress:', error);
    return [];
  }
};

// Get monthly aggregated data for the year
export const getMonthlyProgress = async (): Promise<MonthlyProgress[]> => {
  try {
    const dailyProgress = await getDailyProgress();
    
    // Group by month
    const monthlyData: Record<string, MonthlyProgress> = {};
    
    dailyProgress.forEach(day => {
      const monthYear = day.date.substring(0, 7); // YYYY-MM format
      if (!monthlyData[monthYear]) {
        monthlyData[monthYear] = {
          month: monthYear,
          average_completion: 0,
          total_tasks: 0,
          total_habits: 0
        };
      }
      
      monthlyData[monthYear].total_tasks += day.tasks_completed;
      monthlyData[monthYear].total_habits += day.habits_completed;
    });
    
    // Calculate averages
    Object.values(monthlyData).forEach(month => {
      const daysInMonth = dailyProgress.filter(day => day.date.startsWith(month.month)).length;
      month.average_completion = daysInMonth > 0 
        ? Math.round((month.total_tasks + month.total_habits) / daysInMonth * 10) 
        : 0;
    });
    
    return Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));
  } catch (error) {
    console.error('Error in getMonthlyProgress:', error);
    return [];
  }
};
