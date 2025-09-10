
import { supabase } from '@/integrations/supabase/client';

export interface UserSettings {
  id?: string;
  user_id?: string;
  theme_preference: 'light' | 'dark' | 'system';
  notification_enabled: boolean;
  weekly_goal: number;
  created_at?: string;
  updated_at?: string;
}

export interface UserProfile {
  username?: string | null;
  avatar_url?: string | null;
}

// Get user settings
export async function getUserSettings(): Promise<UserSettings | null> {
  try {
    const { data: user } = await supabase.auth.getUser();
    
    if (!user.user) {
      throw new Error('Not authenticated');
    }
    
    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('id', user.user.id)
      .single();
    
    if (error) {
      console.error('Error fetching settings:', error);
      
      // If settings don't exist yet, create default settings
      if (error.code === 'PGRST116') {
        const defaultSettings: Omit<UserSettings, 'id' | 'created_at' | 'updated_at'> = {
          theme_preference: 'system',
          notification_enabled: true,
          weekly_goal: 5,
        };
        
        const { data: newSettings, error: insertError } = await supabase
          .from('user_settings')
          .insert({ id: user.user.id, ...defaultSettings })
          .select()
          .single();
        
        if (insertError) {
          console.error('Error creating default settings:', insertError);
          return null;
        }
        
        return newSettings as unknown as UserSettings;
      }
      
      return null;
    }
    
    return data as UserSettings;
  } catch (error) {
    console.error('Error in getUserSettings:', error);
    return null;
  }
}

// Update user settings
export async function updateUserSettings(settings: Partial<UserSettings>): Promise<boolean> {
  try {
    const { data: user } = await supabase.auth.getUser();
    
    if (!user.user) {
      throw new Error('Not authenticated');
    }
    
    const { error } = await supabase
      .from('user_settings')
      .update(settings)
      .eq('id', user.user.id);
    
    if (error) {
      console.error('Error updating settings:', error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error in updateUserSettings:', error);
    return false;
  }
}

// Update user profile
export async function updateUserProfile(profile: UserProfile): Promise<boolean> {
  try {
    const { data: user } = await supabase.auth.getUser();
    
    if (!user.user) {
      throw new Error('Not authenticated');
    }
    
    console.log('Updating profile with:', profile);
    
    const { error } = await supabase
      .from('profiles')
      .update(profile)
      .eq('id', user.user.id);
    
    if (error) {
      console.error('Error updating profile:', error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error in updateUserProfile:', error);
    return false;
  }
}
