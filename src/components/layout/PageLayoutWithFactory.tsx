import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import Sidebar from './Sidebar';
// Import the hook from our factory instead of directly
import { useIsMobile } from '@/hooks/HookFactory';

interface PageLayoutProps {
  children: React.ReactNode;
}

/**
 * PageLayout component using the Factory pattern for hooks
 * Instead of importing hooks directly, it uses hooks created by the HookFactory
 */
const PageLayoutWithFactory: React.FC<PageLayoutProps> = ({ children }) => {
  // Using the factory-created hook
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <main 
        className={cn(
          "min-h-screen transition-all duration-300 ease-in-out",
          isMobile ? "pl-0" : (sidebarOpen ? "pl-64" : "pl-0")
        )}
      >
        <div className="container mx-auto max-w-6xl p-4 sm:p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default PageLayoutWithFactory;
