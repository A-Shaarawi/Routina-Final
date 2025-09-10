import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
  user_id: string;
}

export const getUserCalendarEvents = async (): Promise<CalendarEvent[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('calendar_events')
      .select('*')
      .eq('user_id', user.id)
      .order('start_date');

    if (error) {
      console.error('Error fetching calendar events:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Error in getUserCalendarEvents:', error);
    return [];
  }
};

export const getCalendarEventsForMonth = async (year: number, month: number): Promise<CalendarEvent[]> => {
  try {
    // Create date range for the month
    const startDate = new Date(year, month, 1).toISOString();
    const endDate = new Date(year, month + 1, 0).toISOString();

    const { data, error } = await supabase
      .from('calendar_events')
      .select('*')
      .gte('start_date', startDate)
      .lte('end_date', endDate);

    if (error) {
      console.error('Error fetching calendar events for month:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Error in getCalendarEventsForMonth:', error);
    return [];
  }
};

export const createCalendarEvent = async (
  title: string,
  startDate: Date,
  endDate: Date,
  description?: string
): Promise<CalendarEvent | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('calendar_events')
      .insert({
        title,
        description,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        user_id: user.id
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating calendar event:', error);
      toast.error('Failed to create event');
      throw error;
    }

    toast.success('Event created successfully');
    return data;
  } catch (error) {
    console.error('Error in createCalendarEvent:', error);
    return null;
  }
};

export const updateCalendarEvent = async (
  id: string,
  updates: Partial<Omit<CalendarEvent, 'id' | 'created_at' | 'updated_at' | 'user_id'>>
): Promise<CalendarEvent | null> => {
  try {
    const { data, error } = await supabase
      .from('calendar_events')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating calendar event:', error);
      toast.error('Failed to update event');
      throw error;
    }

    toast.success('Event updated successfully');
    return data;
  } catch (error) {
    console.error('Error in updateCalendarEvent:', error);
    return null;
  }
};

export const deleteCalendarEvent = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('calendar_events')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting calendar event:', error);
      toast.error('Failed to delete event');
      throw error;
    }

    toast.success('Event deleted successfully');
    return true;
  } catch (error) {
    console.error('Error in deleteCalendarEvent:', error);
    return false;
  }
};
