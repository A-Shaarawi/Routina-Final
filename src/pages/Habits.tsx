
import React, { useState, useEffect } from 'react';
import PageLayout from '@/components/layout/PageLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { CheckCircle, Circle, Edit, Plus, Trash2, X } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  getUserHabits,
  createHabit,
  deleteHabit,
  toggleHabitCompletion,
  HabitWithCompletions
} from '@/services/habitService';
import { Skeleton } from '@/components/ui/skeleton';

const formSchema = z.object({
  name: z.string().min(1, "Habit name is required"),
  target: z.number().min(1, "Target must be at least 1").max(7, "Target cannot exceed 7 days")
});

type FormValues = z.infer<typeof formSchema>;

const Habits = () => {
  const [habits, setHabits] = useState<HabitWithCompletions[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      target: 7
    }
  });

  const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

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
      .channel('habits-page-changes')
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

  const handleDeleteHabit = async (id: string) => {
    if (confirm('Are you sure you want to delete this habit?')) {
      await deleteHabit(id);
    }
  };

  const onSubmit = async (data: FormValues) => {
    try {
      await createHabit(data.name, data.target);
      setIsCreating(false);
      form.reset();
    } catch (error) {
      console.error('Error creating habit:', error);
      toast.error('Failed to create habit');
    }
  };

  return (
    <PageLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Habits</h1>
        <p className="text-muted-foreground">Track and manage your daily habits.</p>
      </div>
      
      <div className="flex justify-between mb-6">
        <h2 className="text-xl font-semibold">Your Habits</h2>
        <Button 
          onClick={() => setIsCreating(!isCreating)}
          size="sm"
        >
          {isCreating ? (
            <>
              <X className="mr-2 h-4 w-4" />
              Cancel
            </>
          ) : (
            <>
              <Plus className="mr-2 h-4 w-4" />
              New Habit
            </>
          )}
        </Button>
      </div>
      
      {isCreating && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create New Habit</CardTitle>
            <CardDescription>Add a new habit to track daily</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Habit Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Morning Meditation" {...field} />
                      </FormControl>
                      <FormDescription>
                        What habit would you like to track?
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="target"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weekly Target (days)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min={1} 
                          max={7} 
                          {...field} 
                          onChange={(e) => field.onChange(parseInt(e.target.value))}
                        />
                      </FormControl>
                      <FormDescription>
                        How many days per week do you want to do this habit?
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button type="submit" className="w-full">Create Habit</Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}
      
      <Card>
        <CardHeader>
          <CardTitle>Habit Tracking</CardTitle>
          <CardDescription>Manage your recurring habits and track your progress</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {Array(3).fill(null).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center mb-4">
                      <Skeleton className="h-6 w-40" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                    <div className="grid grid-cols-7 gap-2">
                      {Array(7).fill(null).map((_, j) => (
                        <Skeleton key={j} className="h-8 w-8 rounded-full" />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : habits.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-[1fr_repeat(7,30px)_80px] gap-2 items-center mb-2 px-2">
                <div className="font-medium text-sm text-muted-foreground">Habit</div>
                {weekdays.map((day, i) => (
                  <div key={i} className="flex justify-center text-xs font-medium text-muted-foreground">
                    {day}
                  </div>
                ))}
                <div className="font-medium text-sm text-muted-foreground text-center">Actions</div>
              </div>
              
              {habits.map((habit) => (
                <Card key={habit.id} className="border-l-4 border-l-secondary">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-semibold text-lg">{habit.name}</h3>
                      <span className="text-sm text-muted-foreground">
                        Target: {habit.target} days/week
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-[1fr_repeat(7,30px)_80px] gap-2 items-center">
                      <div className="text-sm">
                        Streak: <span className="font-semibold">{habit.streak} days</span>
                      </div>
                      
                      {habit.daysCompleted.map((completed, i) => (
                        <div 
                          key={i} 
                          className="flex justify-center"
                          onClick={() => handleToggleCompletion(habit.id, completed)}
                        >
                          {completed ? (
                            <CheckCircle className="h-6 w-6 text-success cursor-pointer" />
                          ) : (
                            <Circle className="h-6 w-6 text-muted-foreground/30 cursor-pointer" />
                          )}
                        </div>
                      ))}
                      
                      <div className="flex justify-center">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDeleteHabit(habit.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                You haven't created any habits yet. Start by creating your first habit!
              </p>
              {!isCreating && (
                <Button 
                  onClick={() => setIsCreating(true)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Habit
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </PageLayout>
  );
};

export default Habits;
