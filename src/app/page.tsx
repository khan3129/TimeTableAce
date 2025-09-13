"use client";

import { useState } from "react";
import { Bell, Book, Building, Calendar, Home, Search, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DashboardStats } from "@/components/dashboard-stats";
import { TimetableDisplay } from "@/components/timetable-display";
import { TimetableForm } from "@/components/timetable-form";
import { StatusDisplay } from "@/components/status-display";
import { ConflictResolver } from "@/components/conflict-resolver";
import type { GenerationResult, TimetableGrid, TimetableInput } from "@/lib/types";
import { generateTimetable } from "@/lib/solver";
import { FacultiesManager } from "@/components/faculties-manager";
import { RoomsManager } from "@/components/rooms-manager";
import { BatchesManager } from "@/components/batches-manager";
import { SubjectsManager } from "@/components/subjects-manager";

type NavItem = "Dashboard" | "Faculties" | "Rooms" | "Batches" | "Subjects" | "Timetable";
type TimetableState = "form" | "generating" | "success" | "conflict" | "error";

const navIcons: Record<NavItem, React.ElementType> = {
  Dashboard: Home,
  Faculties: Users,
  Rooms: Building,
  Batches: Users,
  Subjects: Book,
  Timetable: Calendar,
};

export default function DashboardPage() {
  const [activeNav, setActiveNav] = useState<NavItem>("Timetable");
  const [timetableState, setTimetableState] = useState<TimetableState>("form");
  const [generationResult, setGenerationResult] = useState<GenerationResult | null>(null);
  const [progress, setProgress] = useState(0);

  const handleGenerate = async (data: TimetableInput) => {
    setTimetableState("generating");
    setProgress(0);
    const result = await generateTimetable(data, setProgress);
    setGenerationResult(result);

    switch (result.status) {
      case "success":
        setTimetableState("success");
        break;
      case "conflict":
        setTimetableState("conflict");
        break;
      case "error":
        setTimetableState("error");
        break;
    }
  };
  
  const handleRerun = () => {
    setTimetableState("form");
    setGenerationResult(null);
  }

  const renderTimetableContent = () => {
    switch (timetableState) {
      case "form":
        return <TimetableForm onGenerate={handleGenerate} isGenerating={false} />;
      case "generating":
        return <StatusDisplay state="generating" progress={progress} error="" />;
      case "success":
        if (generationResult?.status === 'success') {
          return <TimetableDisplay 
            timetable={generationResult.timetable} 
            rooms={generationResult.rooms}
            warnings={generationResult.warnings}
            daysPerWeek={5} // This should come from form input later
            periodsPerDay={6} // This should come from form input later
          />;
        }
        return null;
      case "conflict":
        if (generationResult?.status === 'conflict') {
          return <ConflictResolver conflicts={generationResult.conflicts} onRerun={handleRerun} />;
        }
        return null;
      case "error":
         if (generationResult?.status === 'error') {
          return <StatusDisplay state="error" progress={0} error={generationResult.message} />;
        }
        return null;
      default:
        return null;
    }
  };


  const renderContent = () => {
    switch (activeNav) {
      case "Dashboard":
        return <DashboardStats />;
      case "Timetable":
        return renderTimetableContent();
      case "Faculties":
        return <FacultiesManager />;
      case "Rooms":
        return <RoomsManager />;
      case "Batches":
        return <BatchesManager />;
      case "Subjects":
        return <SubjectsManager />;
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <p className="text-2xl text-muted-foreground">{activeNav} section coming soon.</p>
          </div>
        );
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-40 flex h-full w-16 flex-col items-center justify-between border-r border-border bg-card/50 backdrop-blur-sm py-4">
        <div>
          <div className="p-2 mb-4">
            <Calendar className="h-8 w-8 text-primary" />
          </div>
          <nav className="flex flex-col items-center gap-2">
            {(Object.keys(navIcons) as NavItem[]).map((item) => {
              const Icon = navIcons[item];
              return (
                <Button
                  key={item}
                  variant={activeNav === item ? "secondary" : "ghost"}
                  size="icon"
                  className="rounded-lg transition-all duration-300 hover:scale-110"
                  onClick={() => setActiveNav(item)}
                  aria-label={item}
                >
                  <Icon className="h-5 w-5" />
                </Button>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="flex flex-1 flex-col ml-16">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/50 backdrop-blur-sm px-6">
          <h1 className="text-2xl font-bold text-primary">{activeNav}</h1>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search..."
                className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px] bg-background/50 rounded-lg"
              />
            </div>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Bell className="h-5 w-5" />
              <span className="sr-only">Notifications</span>
            </Button>
            <Avatar className="h-9 w-9">
              <AvatarImage src="https://i.pravatar.cc/150?u=a042581f4e29026704d" alt="@shadcn" />
              <AvatarFallback>U</AvatarFallback>
            </Avatar>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
          <div className="transition-all duration-500 h-full">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}
