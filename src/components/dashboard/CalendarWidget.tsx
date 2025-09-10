
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { getCalendarEventsForMonth, CalendarEvent } from '@/services/calendarService';

const CalendarWidget = () => {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCalendarEvents = async () => {
      if (!date) return;
      
      setIsLoading(true);
      const month = date.getMonth();
      const year = date.getFullYear();
      const data = await getCalendarEventsForMonth(year, month);
      setEvents(data);
      setIsLoading(false);
    };

    fetchCalendarEvents();
    
    // Listen for real-time updates
    const channel = supabase
      .channel('calendar-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'calendar_events' }, 
        () => fetchCalendarEvents()
      )
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, [date]);

  const navigateToCalendarPage = () => {
    navigate('/calendar');
  };

  // Create a set of dates that have events
  const eventDates = new Set(events.map(event => 
    new Date(event.start_date).toISOString().split('T')[0]
  ));

  if (isLoading && events.length === 0) {
    return (
      <Card className="hover-card-shadow">
        <CardHeader>
          <CardTitle className="text-lg font-medium">
            <Skeleton className="h-6 w-24" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[240px] w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover-card-shadow">
      <CardHeader>
        <CardTitle className="text-lg font-medium">Calendar</CardTitle>
      </CardHeader>
      <CardContent>
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          className="pointer-events-auto"
          modifiers={{
            event: (date) => eventDates.has(date.toISOString().split('T')[0])
          }}
          modifiersStyles={{
            event: { fontWeight: 'bold', textDecoration: 'underline' }
          }}
          classNames={{
            day_selected: "bg-secondary text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground",
            day_today: "bg-accent text-accent-foreground",
          }}
        />
        
        <Button 
          onClick={navigateToCalendarPage}
          variant="secondary"
          className="w-full mt-4"
        >
          View full calendar
        </Button>
      </CardContent>
    </Card>
  );
};

export default CalendarWidget;
