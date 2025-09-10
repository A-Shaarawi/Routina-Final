export interface Habit {
  id: string;
  name: string;
  target: number;
  user_id: string;
  created_at: string;
}

export interface HabitCompletion {
  id: string;
  habit_id: string;
  user_id: string;
  completed_date: string;
  created_at: string;
}

export interface HabitWithCompletions extends Habit {
  completions: HabitCompletion[];
  streak: number;
  daysCompleted: boolean[];
}
