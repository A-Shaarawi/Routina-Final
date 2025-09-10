import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Circle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { dataFacade } from '@/services/DataFacade';
import { HabitWithCompletions } from '@/services/types/habit';

const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * HabitTracker component using the Facade pattern
 * Instead of directly calling multiple service methods,
 * it uses the DataFacade which provides a simplified interface
 */
const HabitTrackerWithFacade = () => {
  const [habits, setHabits] = useState<HabitWithCompletions[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHabits = async () => {
      setIsLoading(true);
      // Using the facade instead of direct service call
      const data = await dataFacade.getHabits();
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
    // Using the facade instead of direct service call
    await dataFacade.toggleHabitCompletion(habitId, !currentValue);
  };

  const handleAddHabit = () => {
    navigate('/habits');
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Habits</CardTitle>
          <CardDescription>Track your daily habits</CardDescription>
        </div>
        <Button onClick={handleAddHabit} size="sm" className="h-8 w-8 p-0">
          <Plus className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {Array(3).fill(null).map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <Skeleton className="h-4 w-[120px]" />
                <div className="flex space-x-1">
                  {Array(7).fill(null).map((_, j) => (
                    <Skeleton key={j} className="h-6 w-6 rounded-full" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : habits.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-4 text-center">
            <p className="text-sm text-muted-foreground">No habits yet</p>
            <Button onClick={handleAddHabit} variant="link" size="sm" className="mt-1">
              Add your first habit
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {habits.map((habit) => (
              <div key={habit.id} className="flex items-center justify-between">
                <span className="text-sm font-medium">{habit.name}</span>
                <div className="flex space-x-1">
                  {habit.daysCompleted.map((completed, index) => (
                    <button
                      key={index}
                      className="rounded-full p-0 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                      onClick={() => handleToggleCompletion(habit.id, completed)}
                      aria-label={completed ? "Mark as incomplete" : "Mark as complete"}
                    >
                      {completed ? (
                        <CheckCircle className="h-6 w-6 text-primary" />
                      ) : (
                        <Circle className="h-6 w-6 text-muted-foreground" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default HabitTrackerWithFacade;
