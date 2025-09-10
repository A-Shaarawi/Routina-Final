
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Save } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import {
  saveNote,
  Note
} from '@/services/noteService';

const QuickNote = () => {
  const [note, setNote] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Just set initial state without loading the latest note
    setIsLoading(false);
    setNote('');
  }, []);

  const handleSave = async () => {
    if (note.trim() === '') return;
    
    setIsSaving(true);
    
    // Always create a new note, never pass an ID to update existing ones
    const savedNote = await saveNote(note);
    
    if (savedNote) {
      // Clear the textarea after saving
      setNote('');
    }
    
    setIsSaving(false);
  };

  const navigateToNotesPage = () => {
    navigate('/notes');
  };

  if (isLoading) {
    return (
      <Card className="hover-card-shadow">
        <CardHeader>
          <CardTitle className="text-lg font-medium">
            <Skeleton className="h-6 w-24" />
          </CardTitle>
          <CardDescription><Skeleton className="h-4 w-36" /></CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-[120px] w-full" />
          <div className="flex justify-end">
            <Skeleton className="h-9 w-20" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover-card-shadow">
      <CardHeader>
        <CardTitle className="text-lg font-medium">Quick Note</CardTitle>
        <CardDescription>Jot down your thoughts</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          placeholder="Write your note here..."
          className="min-h-[120px] resize-none"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        
        <div className="flex justify-end">
          <Button 
            onClick={handleSave}
            disabled={isSaving}
            size="sm"
            className="flex items-center gap-1"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
        
        <Button 
          onClick={navigateToNotesPage}
          variant="secondary"
          className="w-full"
        >
          View all notes
        </Button>
      </CardContent>
    </Card>
  );
};

export default QuickNote;
