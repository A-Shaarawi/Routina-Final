
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PlusCircle, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import {
  getUserTasks,
  addTask,
  toggleTaskCompletion,
  deleteTask,
  Task
} from '@/services/taskService';

const TaskList = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTasks = async () => {
      setIsLoading(true);
      const data = await getUserTasks();
      setTasks(data);
      setIsLoading(false);
    };

    fetchTasks();
    
    // Listen for real-time updates
    const channel = supabase
      .channel('task-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'tasks' }, 
        () => fetchTasks()
      )
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTask.trim() === '') return;
    
    await addTask(newTask);
    setNewTask('');
  };

  const handleToggleTask = async (id: string, completed: boolean) => {
    await toggleTaskCompletion(id, !completed);
  };

  const handleDeleteTask = async (id: string) => {
    await deleteTask(id);
  };
  
  const navigateToTasksPage = () => {
    navigate('/tasks');
  };

  if (isLoading) {
    return (
      <Card className="hover-card-shadow">
        <CardHeader>
          <CardTitle className="text-lg font-medium">
            <Skeleton className="h-6 w-16" />
          </CardTitle>
          <CardDescription><Skeleton className="h-4 w-40" /></CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-10" />
          </div>
          
          {Array(4).fill(null).map((_, i) => (
            <div key={i} className="flex items-center justify-between p-2">
              <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-4 w-40" />
              </div>
              <Skeleton className="h-7 w-7 rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover-card-shadow">
      <CardHeader>
        <CardTitle className="text-lg font-medium">Tasks</CardTitle>
        <CardDescription>Manage your daily tasks</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleAddTask} className="flex gap-2">
          <Input
            placeholder="Add a new task..."
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" size="icon">
            <PlusCircle className="h-4 w-4" />
          </Button>
        </form>
        
        <div className="space-y-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50"
            >
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={task.completed}
                  onCheckedChange={() => handleToggleTask(task.id, task.completed)}
                  id={`task-${task.id}`}
                />
                <label
                  htmlFor={`task-${task.id}`}
                  className={`text-sm ${
                    task.completed ? 'line-through text-muted-foreground' : ''
                  }`}
                >
                  {task.text}
                </label>
              </div>
              
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => handleDeleteTask(task.id)}
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          
          {tasks.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-2">
              No tasks yet. Add some tasks to get started!
            </p>
          )}
        </div>
        
        <Button 
          onClick={navigateToTasksPage}
          variant="secondary"
          className="w-full"
        >
          View all tasks
        </Button>
      </CardContent>
    </Card>
  );
};

export default TaskList;
