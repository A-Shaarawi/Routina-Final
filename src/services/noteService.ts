
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Note {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  user_id: string;
}

export const getUserNotes = async (): Promise<Note[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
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
    console.error('Error in getUserNotes:', error);
    return [];
  }
};

export const getNote = async (id: string): Promise<Note | null> => {
  try {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching note:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Error in getNote:', error);
    return null;
  }
};

export const getLatestNote = async (): Promise<Note | null> => {
  try {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // No notes yet
      }
      console.error('Error fetching latest note:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Error in getLatestNote:', error);
    return null;
  }
};

export const saveNote = async (content: string, id?: string): Promise<Note | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    // For QuickNote functionality, create a new note every time
    // Only update existing notes when explicitly passing an ID
    let result;
    
    if (id) {
      // Update existing note
      result = await supabase
        .from('notes')
        .update({ content, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
    } else {
      // Create new note
      result = await supabase
        .from('notes')
        .insert({ content, user_id: user.id })
        .select()
        .single();
    }

    if (result.error) {
      console.error('Error saving note:', result.error);
      toast.error('Failed to save note');
      throw result.error;
    }

    toast.success('Note saved successfully');
    return result.data;
  } catch (error) {
    console.error('Error in saveNote:', error);
    return null;
  }
};

export const deleteNote = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting note:', error);
      toast.error('Failed to delete note');
      throw error;
    }

    toast.success('Note deleted successfully');
    return true;
  } catch (error) {
    console.error('Error in deleteNote:', error);
    return false;
  }
};
