import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Circle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import { getUserHabits, toggleHabitCompletion, HabitWithCompletions } from '@/services/habitService';
import { createHabitSubscription } from '@/services/SubscriptionManager';
import { Subscription } from '@/services/SubscriptionManager';

const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];


const HabitTrackerWithComposite = () => {
  const [habits, setHabits] = useState<HabitWithCompletions[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const subscriptionRef = useRef<Subscription | null>(null);

  const fetchHabits = async () => {
    setIsLoading(true);
    const data = await getUserHabits();
    setHabits(data);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchHabits();
    
    // Create and subscribe using the Composite pattern
    const subscription = createHabitSubscription(fetchHabits);
    subscription.subscribe();
    subscriptionRef.current = subscription;
    
    return () => {
      // Unsubscribe when component unmounts
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
      }
    };
  }, []);

  const handleToggleCompletion = async (habitId: string, currentValue: boolean) => {
    await toggleHabitCompletion(habitId, !currentValue);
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

export default HabitTrackerWithComposite;
