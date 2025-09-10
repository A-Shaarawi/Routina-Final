
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Flame } from 'lucide-react';

interface StreakCardProps {
  currentStreak: number;
  longestStreak: number;
  weeklyProgress: number;
}

const StreakCard: React.FC<StreakCardProps> = ({ 
  currentStreak,
  longestStreak,
  weeklyProgress
}) => {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium flex items-center">
          <Flame className="h-5 w-5 text-orange-500 mr-2" />
          Streak Tracker
        </CardTitle>
        <CardDescription>Your habit consistency</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium">Current Streak</span>
              <span className="text-sm font-medium">{currentStreak} days</span>
            </div>
            <Progress value={Math.min(100, (currentStreak / 30) * 100)} className="h-2" />
          </div>
          
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium">Longest Streak</span>
              <span className="text-sm font-medium">{longestStreak} days</span>
            </div>
            <Progress value={Math.min(100, (longestStreak / 30) * 100)} className="h-2" />
          </div>
          
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium">Weekly Progress</span>
              <span className="text-sm font-medium">{weeklyProgress}%</span>
            </div>
            <Progress value={weeklyProgress} className="h-2" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StreakCard;
