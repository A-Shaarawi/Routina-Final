
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Habit {
  id: string;
  name: string;
  target: number;
  user_id: string;
  created_at: string;
}

export interface HabitCompletion {
  id: string;
  habit_id: string;
  user_id: string;
  completed_date: string;
  created_at: string;
}

export interface HabitWithCompletions extends Habit {
  completions: HabitCompletion[];
  streak: number;
  daysCompleted: boolean[];
}

// Get all habits for the current user
export const getUserHabits = async (): Promise<HabitWithCompletions[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: habits, error } = await supabase
      .from('habits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at');

    if (error) {
      console.error('Error fetching habits:', error);
      throw error;
    }

    // For each habit, get its completions for the past 7 days
    const now = new Date();
    const pastWeekDates = Array(7).fill(null).map((_, i) => {
      const date = new Date(now);
      date.setDate(now.getDate() - 6 + i);
      return date.toISOString().split('T')[0];
    });

    const habitsWithCompletions: HabitWithCompletions[] = await Promise.all(
      habits.map(async (habit) => {
        const { data: completions, error: completionsError } = await supabase
          .from('habit_completions')
          .select('*')
          .eq('habit_id', habit.id)
          .eq('user_id', user.id)
          .gte('completed_date', pastWeekDates[0]);

        if (completionsError) {
          console.error('Error fetching completions:', completionsError);
          return {
            ...habit,
            completions: [],
            streak: 0,
            daysCompleted: Array(7).fill(false),
          };
        }

        // Calculate days completed
        const daysCompleted = pastWeekDates.map(date => 
          completions.some(completion => completion.completed_date === date)
        );

        // Calculate streak (consecutive completed days from today backwards)
        let streak = 0;
        for (let i = daysCompleted.length - 1; i >= 0; i--) {
          if (daysCompleted[i]) {
            streak++;
          } else {
            break;
          }
        }

        return {
          ...habit,
          completions,
          streak,
          daysCompleted,
        };
      })
    );

    return habitsWithCompletions;
  } catch (error) {
    console.error('Error in getUserHabits:', error);
    return [];
  }
};

// Create a new habit
export const createHabit = async (name: string, target: number): Promise<Habit | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('habits')
      .insert({ name, target, user_id: user.id })
      .select()
      .single();

    if (error) {
      console.error('Error creating habit:', error);
      toast.error('Failed to create habit');
      throw error;
    }

    toast.success('Habit created successfully');
    return data;
  } catch (error) {
    console.error('Error in createHabit:', error);
    return null;
  }
};

// Delete a habit
export const deleteHabit = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('habits')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting habit:', error);
      toast.error('Failed to delete habit');
      throw error;
    }

    toast.success('Habit deleted successfully');
    return true;
  } catch (error) {
    console.error('Error in deleteHabit:', error);
    return false;
  }
};

// Toggle habit completion for today
export const toggleHabitCompletion = async (habitId: string, completed: boolean): Promise<boolean> => {
  const today = new Date().toISOString().split('T')[0];
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    if (completed) {
      // Insert completion record
      const { error } = await supabase
        .from('habit_completions')
        .insert({
          habit_id: habitId,
          completed_date: today,
          user_id: user.id
        });

      if (error) {
        // If the error is a duplicate key error, it means the completion already exists
        if (error.code === '23505') {
          return true; // Already marked as completed, so return success
        }
        console.error('Error marking habit as completed:', error);
        toast.error('Failed to mark habit as completed');
        throw error;
      }

      toast.success('Habit marked as completed');
    } else {
      // Delete completion record
      const { error } = await supabase
        .from('habit_completions')
        .delete()
        .eq('habit_id', habitId)
        .eq('completed_date', today);

      if (error) {
        console.error('Error unmarking habit completion:', error);
        toast.error('Failed to unmark habit completion');
        throw error;
      }

      toast.success('Habit completion removed');
    }

    // Update streak information
    await updateUserStreakInfo();
    
    return true;
  } catch (error) {
    console.error('Error in toggleHabitCompletion:', error);
    return false;
  }
};

// Update user streak information
export const updateUserStreakInfo = async (): Promise<void> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: habits } = await supabase
      .from('habits')
      .select('*');

    if (!habits || habits.length === 0) {
      return;
    }

    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    // Calculate streak based on habit completions
    let currentStreak = 0;
    let checkDate = new Date();
    let streakActive = true;

    while (streakActive) {
      const dateStr = checkDate.toISOString().split('T')[0];
      
      // Check if any habit was completed on this date
      const { data: completions } = await supabase
        .from('habit_completions')
        .select('id')
        .eq('completed_date', dateStr)
        .limit(1);

      if (completions && completions.length > 0) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        streakActive = false;
      }
    }

    // Calculate weekly progress
    const startOfWeek = new Date(now);
    const dayOfWeek = now.getDay();
    startOfWeek.setDate(now.getDate() - dayOfWeek);
    
    const weekStart = startOfWeek.toISOString().split('T')[0];
    
    const { data: weekCompletions } = await supabase
      .from('habit_completions')
      .select('id, completed_date')
      .gte('completed_date', weekStart);

    // Count unique days with completions
    const uniqueDays = new Set(weekCompletions?.map(c => c.completed_date) || []);
    const daysWithCompletions = uniqueDays.size;
    
    // Weekly progress as percentage (maximum is 7 days)
    const weeklyProgress = Math.min(100, Math.round((daysWithCompletions / 7) * 100));

    // Get current longest streak
    const { data: streakData } = await supabase
      .from('streaks')
      .select('longest_streak')
      .limit(1);

    let longestStreak = currentStreak;
    if (streakData && streakData.length > 0 && streakData[0].longest_streak > currentStreak) {
      longestStreak = streakData[0].longest_streak;
    }

    // Upsert streak data
    const { error } = await supabase
      .from('streaks')
      .upsert({
        current_streak: currentStreak,
        longest_streak: longestStreak,
        weekly_progress: weeklyProgress,
        last_activity_date: today,
        user_id: user.id
      });

    if (error) {
      console.error('Error updating streak data:', error);
    }
  } catch (error) {
    console.error('Error in updateUserStreakInfo:', error);
  }
};

// Get user streak information
export const getUserStreakInfo = async () => {
  try {
    const { data, error } = await supabase
      .from('streaks')
      .select('*')
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No streak data yet, create default
        await updateUserStreakInfo();
        return {
          currentStreak: 0,
          longestStreak: 0,
          weeklyProgress: 0
        };
      }
      console.error('Error fetching streak info:', error);
      throw error;
    }

    return {
      currentStreak: data.current_streak,
      longestStreak: data.longest_streak,
      weeklyProgress: data.weekly_progress
    };
  } catch (error) {
    console.error('Error in getUserStreakInfo:', error);
    return {
      currentStreak: 0,
      longestStreak: 0,
      weeklyProgress: 0
    };
  }
};
