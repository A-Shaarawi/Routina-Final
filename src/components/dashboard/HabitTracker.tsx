
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Circle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import {
  getUserHabits,
  toggleHabitCompletion,
  HabitWithCompletions
} from '@/services/habitService';

const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const HabitTracker = () => {
  const [habits, setHabits] = useState<HabitWithCompletions[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHabits = async () => {
      setIsLoading(true);
      const data = await getUserHabits();
      setHabits(data);
      setIsLoading(false);
    };

    fetchHabits();
    
    // Listen for real-time updates
    const channel = supabase
      .channel('habit-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'habits' }, 
        () => fetchHabits()
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'habit_completions' }, 
        () => fetchHabits()
      )
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleToggleCompletion = async (habitId: string, currentValue: boolean) => {
    await toggleHabitCompletion(habitId, !currentValue);
  };

  const navigateToHabitsPage = () => {
    navigate('/habits');
  };

  if (isLoading) {
    return (
      <Card className="hover-card-shadow">
        <CardHeader>
          <CardTitle className="text-lg font-medium flex items-center justify-between">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-24" />
          </CardTitle>
          <CardDescription>
            <Skeleton className="h-4 w-40" />
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array(4).fill(null).map((_, i) => (
              <div key={i} className="grid grid-cols-[1fr_repeat(7,30px)] gap-2 items-center">
                <Skeleton className="h-5 w-full" />
                {Array(7).fill(null).map((_, j) => (
                  <Skeleton key={j} className="h-5 w-5 rounded-full" />
                ))}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover-card-shadow">
      <CardHeader>
        <CardTitle className="text-lg font-medium flex items-center justify-between">
          <span>Habit Tracker</span>
          <span className="text-sm font-normal text-muted-foreground">This Week</span>
        </CardTitle>
        <CardDescription>Track your daily habits</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-[1fr_repeat(7,30px)] gap-2 items-center mb-2 px-2">
            <div className="font-medium text-sm text-muted-foreground">Habit</div>
            {weekdays.map((day, i) => (
              <div key={i} className="flex justify-center text-xs font-medium text-muted-foreground">
                {day}
              </div>
            ))}
          </div>
          
          {habits.length > 0 ? (
            habits.map((habit) => (
              <div 
                key={habit.id}
                className="grid grid-cols-[1fr_repeat(7,30px)] gap-2 items-center px-2 py-1 rounded-md hover:bg-muted/50"
              >
                <div className="truncate font-medium text-sm">{habit.name}</div>
                {habit.daysCompleted.map((completed, i) => (
                  <div 
                    key={i} 
                    className="flex justify-center"
                    onClick={() => handleToggleCompletion(habit.id, completed)}
                  >
                    {completed ? (
                      <CheckCircle className="h-5 w-5 text-success cursor-pointer" />
                    ) : (
                      <Circle className="h-5 w-5 text-muted-foreground/30 cursor-pointer" />
                    )}
                  </div>
                ))}
              </div>
            ))
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              <p>No habits added yet.</p>
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-2"
                onClick={navigateToHabitsPage}
              >
                <Plus className="h-4 w-4 mr-1" />
                Create your first habit
              </Button>
            </div>
          )}
          
          <Button 
            onClick={navigateToHabitsPage}
            variant="secondary"
            className="w-full mt-4"
          >
            View all habits
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default HabitTracker;
