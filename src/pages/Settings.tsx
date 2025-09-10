import React, { useState, useEffect } from 'react';
import PageLayout from '@/components/layout/PageLayout';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { getUserSettings, updateUserSettings, updateUserProfile, UserSettings } from '@/services/settingsService';
import { toast } from 'sonner';
import { Settings as SettingsIcon, UserRound, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

const Settings = () => {
  const { user, profile, updateLocalProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  
  // Profile form state
  const [username, setUsername] = useState<string>('');
  
  // Settings form state
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);
  const [weeklyGoal, setWeeklyGoal] = useState<number>(5);
  
  useEffect(() => {
    const loadSettings = async () => {
      setIsLoading(true);
      try {
        const userSettings = await getUserSettings();
        if (userSettings) {
          setSettings(userSettings);
          setNotificationsEnabled(userSettings.notification_enabled);
          setWeeklyGoal(userSettings.weekly_goal);
          
          // If theme preference is stored in settings, use it
          if (userSettings.theme_preference) {
            setTheme(userSettings.theme_preference);
          }
        }
        
        // Set profile data
        if (profile) {
          setUsername(profile.username || '');
        }
      } catch (error) {
        console.error('Error loading settings:', error);
        toast.error('Failed to load user settings');
      } finally {
        setIsLoading(false);
      }
    };
    
    loadSettings();
  }, [profile, setTheme]);
  
  const handleSaveProfile = async () => {
    try {
      const success = await updateUserProfile({ username });
      if (success) {
        toast.success('Profile updated successfully');
        // Update local profile data to reflect changes immediately in UI
        updateLocalProfile({ username });
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('Failed to update profile');
    }
  };
  
  const handleSaveSettings = async () => {
    if (!settings) return;
    
    try {
      const updatedSettings = {
        notification_enabled: notificationsEnabled,
        weekly_goal: weeklyGoal,
      };
      
      const success = await updateUserSettings(updatedSettings);
      if (success) {
        setSettings({ ...settings, ...updatedSettings });
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to update settings');
    }
  };
  
  const handleThemeChange = async (newTheme: 'light' | 'dark' | 'system') => {
    try {
      setTheme(newTheme);
      if (settings) {
        const success = await updateUserSettings({ theme_preference: newTheme });
        if (!success) {
          toast.error('Failed to update theme preference');
        }
      }
    } catch (error) {
      console.error('Error updating theme:', error);
      toast.error('Failed to update theme');
    }
  };
  
  return (
    <PageLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account preferences.</p>
      </div>
      
      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile" className="flex items-center gap-2">
            <UserRound className="h-4 w-4" />
            <span>Profile</span>
          </TabsTrigger>
          <TabsTrigger value="preferences" className="flex items-center gap-2">
            <SettingsIcon className="h-4 w-4" />
            <span>Preferences</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="profile" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Manage your public profile information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" value={user?.email || ''} disabled />
                    <p className="text-xs text-muted-foreground">
                      Email cannot be changed
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="username">Username</Label>
                    <Input 
                      id="username" 
                      value={username} 
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </>
              )}
            </CardContent>
            <CardFooter>
              <Button
                onClick={handleSaveProfile}
                disabled={isLoading || !username}
              >
                Save Changes
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        <TabsContent value="preferences" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>
                Customize your app experience
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {isLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="theme">Theme</Label>
                      <p className="text-xs text-muted-foreground">
                        Choose light, dark, or system theme
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button 
                        variant={theme === 'light' ? 'default' : 'outline'} 
                        size="sm"
                        onClick={() => handleThemeChange('light')}
                        className="flex items-center gap-2"
                      >
                        <Sun className="h-4 w-4" />
                        Light
                      </Button>
                      <Button 
                        variant={theme === 'dark' ? 'default' : 'outline'} 
                        size="sm"
                        onClick={() => handleThemeChange('dark')}
                        className="flex items-center gap-2"
                      >
                        <Moon className="h-4 w-4" />
                        Dark
                      </Button>
                      <Button 
                        variant={theme === 'system' ? 'default' : 'outline'} 
                        size="sm"
                        onClick={() => handleThemeChange('system')}
                      >
                        System
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="notifications">Notifications</Label>
                      <p className="text-xs text-muted-foreground">
                        Receive notifications about your progress
                      </p>
                    </div>
                    <Switch
                      id="notifications"
                      checked={notificationsEnabled}
                      onCheckedChange={setNotificationsEnabled}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="weeklyGoal">Weekly Goal (days)</Label>
                    <Input
                      id="weeklyGoal"
                      type="number"
                      min={1}
                      max={7}
                      value={weeklyGoal}
                      onChange={(e) => setWeeklyGoal(parseInt(e.target.value) || 5)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Set your weekly habit goal (1-7 days)
                    </p>
                  </div>
                </>
              )}
            </CardContent>
            <CardFooter>
              <Button 
                onClick={handleSaveSettings} 
                disabled={isLoading}
              >
                Save Preferences
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
};

export default Settings;
