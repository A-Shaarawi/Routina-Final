import React, { useState, useEffect, useContext } from 'react';
import { ThemeContext } from '@/context/ThemeContext';
import { AuthContext } from '@/context/AuthContext';
import { ToasterToast } from '@/components/ui/toast';


class HookFactory {
  // Create a hook for detecting mobile viewport
  createMobileHook(breakpoint = 768) {
    return function useIsMobile() {
      const [isMobile, setIsMobile] = useState<boolean | undefined>(undefined);

      useEffect(() => {
        const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
        const onChange = () => {
          setIsMobile(window.innerWidth < breakpoint);
        };
        mql.addEventListener("change", onChange);
        setIsMobile(window.innerWidth < breakpoint);
        return () => mql.removeEventListener("change", onChange);
      }, []);

      return !!isMobile;
    };
  }

  // Create a hook for theme management
  createThemeHook() {
    return function useTheme() {
      const context = useContext(ThemeContext);
      if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
      }
      return context;
    };
  }

  // Create a hook for authentication
  createAuthHook() {
    return function useAuth() {
      const context = useContext(AuthContext);
      if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
      }
      return context;
    };
  }

  // Create a toast hook with custom configuration
  createToastHook(limit = 1, removeDelay = 1000000) {
    return function useToast() {
      // Define action types
      const actionTypes = {
        ADD_TOAST: "ADD_TOAST",
        UPDATE_TOAST: "UPDATE_TOAST",
        DISMISS_TOAST: "DISMISS_TOAST",
        REMOVE_TOAST: "REMOVE_TOAST",
      } as const;

      // Define state and actions
      type State = { toasts: ToasterToast[] };
      type ActionType = typeof actionTypes;
      
      type Action =
        | { type: ActionType["ADD_TOAST"]; toast: ToasterToast }
        | { type: ActionType["UPDATE_TOAST"]; toast: Partial<ToasterToast> }
        | { type: ActionType["DISMISS_TOAST"]; toastId?: string }
        | { type: ActionType["REMOVE_TOAST"]; toastId?: string };

      // Create reducer
      const reducer = (state: State, action: Action): State => {
        switch (action.type) {
          case "ADD_TOAST":
            return {
              ...state,
              toasts: [action.toast, ...state.toasts].slice(0, limit),
            };
          case "UPDATE_TOAST":
            return {
              ...state,
              toasts: state.toasts.map((t) =>
                t.id === action.toast.id ? { ...t, ...action.toast } : t
              ),
            };
          case "DISMISS_TOAST":
            return {
              ...state,
              toasts: state.toasts.map((t) =>
                t.id === action.toastId || action.toastId === undefined
                  ? { ...t, open: false }
                  : t
              ),
            };
          case "REMOVE_TOAST":
            if (action.toastId === undefined) {
              return { ...state, toasts: [] };
            }
            return {
              ...state,
              toasts: state.toasts.filter((t) => t.id !== action.toastId),
            };
        }
      };

      // Set up state management
      const [memoryState, setMemoryState] = useState<State>({ toasts: [] });
      
      // Generate ID for toasts
      let count = 0;
      const genId = () => {
        count = (count + 1) % Number.MAX_SAFE_INTEGER;
        return count.toString();
      };

      // Create toast function
      const toast = (props: Omit<ToasterToast, "id">) => {
        const id = genId();
        
        const update = (props: ToasterToast) =>
          setMemoryState((state) => reducer(state, { type: "UPDATE_TOAST", toast: { ...props, id } }));
          
        const dismiss = () => 
          setMemoryState((state) => reducer(state, { type: "DISMISS_TOAST", toastId: id }));

        setMemoryState((state) => 
          reducer(state, {
            type: "ADD_TOAST",
            toast: {
              ...props,
              id,
              open: true,
              onOpenChange: (open) => {
                if (!open) dismiss();
              },
            },
          })
        );

        return { id, dismiss, update };
      };

      return {
        ...memoryState,
        toast,
        dismiss: (toastId?: string) => 
          setMemoryState((state) => reducer(state, { type: "DISMISS_TOAST", toastId })),
      };
    };
  }
}

// Export a singleton instance
export const hookFactory = new HookFactory();

// Export pre-configured hooks
export const useIsMobile = hookFactory.createMobileHook();
export const useTheme = hookFactory.createThemeHook();
export const useAuth = hookFactory.createAuthHook();
export const useToast = hookFactory.createToastHook();
