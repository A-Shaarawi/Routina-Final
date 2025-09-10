
import React, { useState, useEffect } from 'react';
import PageLayout from '@/components/layout/PageLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Plus, Save, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import {
  getUserNotes,
  saveNote,
  deleteNote,
  Note
} from '@/services/noteService';

const Notes = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [currentNote, setCurrentNote] = useState<Note | null>(null);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchNotes = async () => {
      setIsLoading(true);
      const data = await getUserNotes();
      setNotes(data);
      setIsLoading(false);
    };

    fetchNotes();
    
    // Listen for real-time updates
    const channel = supabase
      .channel('notes-page-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'notes' }, 
        () => fetchNotes()
      )
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleCreateNote = () => {
    setCurrentNote(null);
    setNewNoteContent('');
    setIsCreating(true);
  };

  const handleSelectNote = (note: Note) => {
    setCurrentNote(note);
    setNewNoteContent(note.content);
    setIsCreating(true);
  };

  const handleSaveNote = async () => {
    if (newNoteContent.trim() === '') return;
    
    setIsSaving(true);
    await saveNote(newNoteContent, currentNote?.id);
    setIsSaving(false);
    setIsCreating(false);
  };

  const handleDeleteNote = async (id: string) => {
    if (confirm('Are you sure you want to delete this note?')) {
      await deleteNote(id);
      if (currentNote?.id === id) {
        setCurrentNote(null);
        setIsCreating(false);
      }
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <PageLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
        <p className="text-muted-foreground">Capture your ideas and thoughts.</p>
      </div>
      
      <div className="flex justify-between mb-6">
        <h2 className="text-xl font-semibold">Your Notes</h2>
        <Button 
          onClick={handleCreateNote}
          size="sm"
        >
          <Plus className="mr-2 h-4 w-4" />
          New Note
        </Button>
      </div>
      
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            {Array(3).fill(null).map((_, i) => (
              <Card key={i} className="cursor-pointer">
                <CardContent className="p-4">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-full mb-1" />
                  <Skeleton className="h-4 w-2/3 mb-1" />
                  <Skeleton className="h-4 w-1/2 mb-2" />
                  <Skeleton className="h-4 w-1/4" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-[300px] w-full" />
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            {notes.length > 0 ? (
              notes.map((note) => (
                <Card 
                  key={note.id} 
                  className={`cursor-pointer ${currentNote?.id === note.id ? 'border-secondary' : ''}`}
                  onClick={() => handleSelectNote(note)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs text-muted-foreground">
                        {formatDate(note.updated_at)}
                      </span>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNote(note.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="line-clamp-3 text-sm">
                      {note.content}
                    </p>
                  </CardContent>
                </Card>
              ))
            ) : !isCreating ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">
                  You haven't created any notes yet. Start by creating your first note!
                </p>
                <Button onClick={handleCreateNote}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Note
                </Button>
              </div>
            ) : null}
          </div>
          
          {isCreating && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {currentNote ? 'Edit Note' : 'New Note'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Write your note here..."
                  className="min-h-[300px] mb-4"
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                />
                <div className="flex justify-end">
                  <Button 
                    onClick={handleSaveNote}
                    disabled={isSaving || newNoteContent.trim() === ''}
                    className="flex items-center gap-1"
                  >
                    <Save className="h-4 w-4" />
                    {isSaving ? "Saving..." : "Save Note"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </PageLayout>
  );
};

export default Notes;
