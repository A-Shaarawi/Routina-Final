
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  created_at: string;
  updated_at: string;
  user_id: string;
}

export const getUserTasks = async (): Promise<Task[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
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
    console.error('Error in getUserTasks:', error);
    return [];
  }
};

export const addTask = async (text: string): Promise<Task | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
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
};

export const toggleTaskCompletion = async (id: string, completed: boolean): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('tasks')
      .update({ completed, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error toggling task completion:', error);
      toast.error('Failed to update task');
      throw error;
    }

    return true;
  } catch (error) {
    console.error('Error in toggleTaskCompletion:', error);
    return false;
  }
};

export const deleteTask = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting task:', error);
      toast.error('Failed to delete task');
      throw error;
    }

    toast.success('Task deleted successfully');
    return true;
  } catch (error) {
    console.error('Error in deleteTask:', error);
    return false;
  }
};
