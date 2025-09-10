import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Subscription interface for the Composite pattern
 */
export interface Subscription {
  subscribe(): void;
  unsubscribe(): void;
}

/**
 * SingleSubscription represents a leaf node in the Composite pattern
 */
class SingleSubscription implements Subscription {
  private channel: RealtimeChannel | null = null;
  private channelName: string;
  private table: string;
  private callback: () => void;

  constructor(channelName: string, table: string, callback: () => void) {
    this.channelName = channelName;
    this.table = table;
    this.callback = callback;
  }

  subscribe(): void {
    this.channel = supabase
      .channel(this.channelName)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: this.table },
        () => this.callback()
      )
      .subscribe();
  }

  unsubscribe(): void {
    if (this.channel) {
      supabase.removeChannel(this.channel);
      this.channel = null;
    }
  }
}


class CompositeSubscription implements Subscription {
  private subscriptions: Subscription[] = [];
  private name: string;

  constructor(name: string) {
    this.name = name;
  }

  add(subscription: Subscription): void {
    this.subscriptions.push(subscription);
  }

  remove(subscription: Subscription): void {
    const index = this.subscriptions.indexOf(subscription);
    if (index !== -1) {
      this.subscriptions.splice(index, 1);
    }
  }

  subscribe(): void {
    this.subscriptions.forEach(subscription => subscription.subscribe());
  }

  unsubscribe(): void {
    this.subscriptions.forEach(subscription => subscription.unsubscribe());
  }
}

/**
 * Factory method to create a habit subscription
 */
export function createHabitSubscription(callback: () => void): Subscription {
  const composite = new CompositeSubscription('habits');

  // Add subscriptions for both habits and habit_completions tables
  composite.add(new SingleSubscription('habits-changes', 'habits', callback));
  composite.add(new SingleSubscription('habit-completions-changes', 'habit_completions', callback));

  return composite;
}

/**
 * Factory method to create a task subscription
 */
export function createTaskSubscription(callback: () => void): Subscription {
  return new SingleSubscription('tasks-changes', 'tasks', callback);
}

/**
 * Factory method to create a note subscription
 */
export function createNoteSubscription(callback: () => void): Subscription {
  return new SingleSubscription('notes-changes', 'notes', callback);
}

/**
 * Factory method to create a dashboard subscription that listens to all changes
 */
export function createDashboardSubscription(callback: () => void): Subscription {
  const composite = new CompositeSubscription('dashboard');

  composite.add(createHabitSubscription(callback));
  composite.add(createTaskSubscription(callback));
  composite.add(createNoteSubscription(callback));

  return composite;
}
