"use client";

import { useState, useEffect } from "react";
import { Bell, Book, Building, Calendar, Home, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DashboardStats } from "@/components/dashboard-stats";
import { TimetableDisplay } from "@/components/timetable-display";
import { TimetableForm, type TimetableConstraints } from "@/components/timetable-form";
import { StatusDisplay } from "@/components/status-display";
import { ConflictResolver } from "@/components/conflict-resolver";
import type { GenerationResult, TimetableInput, Faculty, Room, Batch, Subject, TimetableGrid } from "@/lib/types";
import { generateTimetable } from "@/lib/solver";
import { FacultiesManager } from "@/components/faculties-manager";
import { RoomsManager } from "@/components/rooms-manager";
import { BatchesManager } from "@/components/batches-manager";
import { SubjectsManager } from "@/components/subjects-manager";
import { collection, onSnapshot, doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { GlobalSearch } from "@/components/global-search";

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
  const { toast } = useToast();

  const [faculties, setFaculties] = useState<string[]>([]);
  const [rooms, setRooms] = useState<string[]>([]);
  const [batches, setBatches] = useState<string[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [isLoadingResources, setIsLoadingResources] = useState(true);

  // State to handle highlighted item from search
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);

  useEffect(() => {
    const unsubFaculties = onSnapshot(collection(db, "faculties"), (snapshot) => {
      setFaculties(snapshot.docs.map(doc => (doc.data() as Faculty).name));
    });
    const unsubRooms = onSnapshot(collection(db, "rooms"), (snapshot) => {
      setRooms(snapshot.docs.map(doc => (doc.data() as Room).name));
    });
    const unsubBatches = onSnapshot(collection(db, "batches"), (snapshot) => {
      setBatches(snapshot.docs.map(doc => (doc.data() as Batch).name));
    });
    const unsubSubjects = onSnapshot(collection(db, "subjects"), (snapshot) => {
      setSubjects(snapshot.docs.map(doc => (doc.data() as Subject).name));
    });

    Promise.all([
      new Promise(res => onSnapshot(collection(db, "faculties"), res)),
      new Promise(res => onSnapshot(collection(db, "rooms"), res)),
      new Promise(res => onSnapshot(collection(db, "batches"), res)),
      new Promise(res => onSnapshot(collection(db, "subjects"), res)),
    ]).then(() => setIsLoadingResources(false));
    
    return () => {
      unsubFaculties();
      unsubRooms();
      unsubBatches();
      unsubSubjects();
    };
  }, []);

  const saveTimetable = async (grid: TimetableGrid, days: number, periods: number) => {
    try {
      const flatSchedule = grid.flat(2).filter(Boolean); // Flatten and remove nulls
      await setDoc(doc(db, "timetables", "latest"), {
        schedule: flatSchedule,
        createdAt: new Date(),
        daysPerWeek: days,
        periodsPerDay: periods,
      });
      toast({
        title: "Timetable Saved",
        description: "The latest timetable has been saved successfully.",
      })
    } catch (error) {
      console.error("Error saving timetable:", error);
       toast({
        title: "Error",
        description: "Could not save the timetable.",
        variant: "destructive",
      })
    }
  };


  const handleGenerate = async (constraints: TimetableConstraints) => {
    setTimetableState("generating");
    setProgress(0);

    const timetableInput: TimetableInput = {
      ...constraints,
      faculties,
      rooms,
      batches,
      subjects,
    };

    const result = await generateTimetable(timetableInput, setProgress);
    setGenerationResult(result);

    switch (result.status) {
      case "success":
        setTimetableState("success");
        await saveTimetable(result.timetable, result.daysPerWeek, result.periodsPerDay);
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

  const handleSearchResult = (itemType: NavItem, itemId: string) => {
    setActiveNav(itemType);
    setHighlightedItemId(itemId);
    // Reset highlight after a delay to allow for animation
    setTimeout(() => setHighlightedItemId(null), 2000);
  };


  const renderTimetableContent = () => {
    switch (timetableState) {
      case "form":
        return <TimetableForm onGenerate={handleGenerate} isGenerating={false} isLoadingResources={isLoadingResources} />;
      case "generating":
        return <StatusDisplay state="generating" progress={progress} error="" />;
      case "success":
        if (generationResult?.status === 'success') {
          return <TimetableDisplay 
            timetable={generationResult.timetable} 
            rooms={generationResult.rooms}
            warnings={generationResult.warnings}
            daysPerWeek={generationResult.daysPerWeek}
            periodsPerDay={generationResult.periodsPerDay}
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
        return <FacultiesManager highlightedId={highlightedItemId} />;
      case "Rooms":
        return <RoomsManager highlightedId={highlightedItemId} />;
      case "Batches":
        return <BatchesManager highlightedId={highlightedItemId} />;
      case "Subjects":
        return <SubjectsManager highlightedId={highlightedItemId} />;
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
            <GlobalSearch onResultClick={handleSearchResult} />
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
