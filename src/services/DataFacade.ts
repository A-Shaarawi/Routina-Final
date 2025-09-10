import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Habit, HabitCompletion, HabitWithCompletions } from './types/habit';
import { Task } from './types/task';
import { Note } from './types/note';


class DataFacade {
  // User-related methods
  async getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data.user;
  }

  // Habit-related methods
  async getHabits() {
    try {
      const user = await this.getCurrentUser();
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

          // Calculate streak
          const streak = this.calculateStreak(completions);

          return {
            ...habit,
            completions: completions || [],
            streak,
            daysCompleted,
          };
        })
      );

      return habitsWithCompletions;
    } catch (error) {
      console.error('Error in getHabits:', error);
      return [];
    }
  }

  async createHabit(name: string, target: number) {
    try {
      const user = await this.getCurrentUser();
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
  }

  async deleteHabit(id: string) {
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
  }

  async toggleHabitCompletion(habitId: string, completed: boolean) {
    const today = new Date().toISOString().split('T')[0];
    
    try {
      const user = await this.getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      if (completed) {
        // Add completion record
        const { error } = await supabase
          .from('habit_completions')
          .insert({
            habit_id: habitId,
            user_id: user.id,
            completed_date: today
          });

        if (error) {
          console.error('Error completing habit:', error);
          toast.error('Failed to mark habit as completed');
          throw error;
        }

        toast.success('Habit marked as completed');
      } else {
        // Remove completion record
        const { error } = await supabase
          .from('habit_completions')
          .delete()
          .eq('habit_id', habitId)
          .eq('user_id', user.id)
          .eq('completed_date', today);

        if (error) {
          console.error('Error uncompleting habit:', error);
          toast.error('Failed to mark habit as not completed');
          throw error;
        }

        toast.success('Habit marked as not completed');
      }

      return true;
    } catch (error) {
      console.error('Error in toggleHabitCompletion:', error);
      return false;
    }
  }

  // Task-related methods
  async getTasks() {
    try {
      const user = await this.getCurrentUser();
      if (!user) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at');

      if (error) {
        console.error('Error fetching tasks:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Error in getTasks:', error);
      return [];
    }
  }

  async addTask(text: string) {
    try {
      const user = await this.getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('tasks')
        .insert({ text, user_id: user.id })
        .select()
        .single();

      if (error) {
        console.error('Error adding task:', error);
        toast.error('Failed to add task');
        throw error;
      }

      toast.success('Task added successfully');
      return data;
    } catch (error) {
      console.error('Error in addTask:', error);
      return null;
    }
  }

  // Note-related methods
  async getNotes() {
    try {
      const user = await this.getCurrentUser();
      if (!user) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('Error fetching notes:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Error in getNotes:', error);
      return [];
    }
  }

  // Helper methods
  private calculateStreak(completions: HabitCompletion[]) {
    // Implementation of streak calculation
    return completions.length > 0 ? completions.length : 0;
  }
}

// Export a singleton instance
export const dataFacade = new DataFacade();
