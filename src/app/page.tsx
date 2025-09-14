
"use client";

import { useState, useEffect } from "react";
import { Bell, Book, Building, Calendar, Database, Users, LogOut, User, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardStats } from "@/components/dashboard-stats";
import { TimetableDisplay } from "@/components/timetable-display";
import { TimetableForm, type TimetableConstraints } from "@/components/timetable-form";
import { StatusDisplay } from "@/components/status-display";
import { ConflictResolver } from "@/components/conflict-resolver";
import type { GenerationResult, TimetableInput, Faculty, Room, Batch, Subject, BatchedTimetable, TimetableSlot } from "@/lib/types";
import { generateTimetable } from "@/lib/solver";
import { FacultiesManager } from "@/components/faculties-manager";
import { RoomsManager } from "@/components/rooms-manager";
import { BatchesManager } from "@/components/batches-manager";
import { SubjectsManager } from "@/components/subjects-manager";
import { LeaveRequestManager } from "@/components/leave-request-manager";
import { collection, onSnapshot, doc, setDoc, writeBatch, getDocs, query, where } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { GlobalSearch, type SearchResult } from "@/components/global-search";
import { FacultyDetailDialog } from "@/components/faculty-detail-dialog";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

type NavItem = "Dashboard" | "Faculties" | "Rooms" | "Batches" | "Subjects" | "Timetable" | "Leave Requests";
type TimetableState = "form" | "generating" | "success" | "conflict" | "error";

const navIcons: Record<NavItem, React.ElementType> = {
  Dashboard: Users,
  Faculties: Users,
  Rooms: Building,
  Batches: Users,
  Subjects: Book,
  Timetable: Calendar,
  "Leave Requests": Send,
};

export default function DashboardPage() {
  const [activeNav, setActiveNav] = useState<NavItem>("Timetable");
  const [timetableState, setTimetableState] = useState<TimetableState>("form");
  const [generationResult, setGenerationResult] = useState<GenerationResult | null>(null);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoadingResources, setIsLoadingResources] = useState(true);

  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);

  // State for faculty detail dialog
  const [selectedFaculty, setSelectedFaculty] = useState<Faculty | null>(null);
  const [isFacultyDetailOpen, setIsFacultyDetailOpen] = useState(false);

  const router = useRouter();
  const { user, userRole, loading, userProfile } = useAuth();

   useEffect(() => {
    if (loading) {
      return; // Wait until loading is finished
    }
    if (!user) {
      router.push('/login');
    } else if (userRole !== 'Admin') {
      router.push('/faculty-dashboard'); 
    }
  }, [user, userRole, loading, router]);


  useEffect(() => {
    const unsubFaculties = onSnapshot(collection(db, "faculties"), (snapshot) => {
      setFaculties(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Faculty)));
    });
    const unsubRooms = onSnapshot(collection(db, "rooms"), (snapshot) => {
      setRooms(snapshot.docs.map(doc => ({id: doc.id, ...doc.data()} as Room)));
    });
    const unsubBatches = onSnapshot(collection(db, "batches"), (snapshot) => {
      setBatches(snapshot.docs.map(doc => ({id: doc.id, ...doc.data()} as Batch)));
    });
    const unsubSubjects = onSnapshot(collection(db, "subjects"), (snapshot) => {
      setSubjects(snapshot.docs.map(doc => ({id: doc.id, ...doc.data()} as Subject)));
    });
     // Listen for pending leave requests
    const q = query(collection(db, "leave_requests"), where("status", "==", "pending"));
    const unsubLeaveRequests = onSnapshot(q, (snapshot) => {
      setPendingLeaveCount(snapshot.size);
    });

    Promise.all([
      getDocs(collection(db, "faculties")),
      getDocs(collection(db, "rooms")),
      getDocs(collection(db, "batches")),
      getDocs(collection(db, "subjects")),
    ]).then(() => setIsLoadingResources(false));
    
    return () => {
      unsubFaculties();
      unsubRooms();
      unsubBatches();
      unsubSubjects();
      unsubLeaveRequests();
    };
  }, []);

  const seedDatabase = async () => {
    setIsSeeding(true);
    try {
      const collectionsToCheck = ["faculties", "subjects", "rooms", "batches"];
      let isDataPresent = false;
      for (const col of collectionsToCheck) {
        const snapshot = await getDocs(collection(db, col));
        if (!snapshot.empty) {
          isDataPresent = true;
          break;
        }
      }

      if (isDataPresent) {
        toast({
          title: "Database Already Seeded",
          description: "Your database already contains data. Seeding was skipped.",
          variant: "default",
        });
        setIsSeeding(false);
        return;
      }

      const batch = writeBatch(db);

      const facultiesData = [
          { name: "Maha", email: "maha@example.com", subjects: ["Calculus", "Linear Algebra"] },
          { name: "Iqbal", email: "iqbal@example.com", subjects: ["Quantum Physics", "Classical Mechanics"] },
          { name: "Gautham", email: "gautham@example.com", subjects: ["Data Structures", "Algorithms"] },
          { name: "Reshma", email: "reshma@example.com", subjects: ["Organic Chemistry", "Biochemistry"] },
          { name: "Selva", email: "selva@example.com", subjects: ["Thermodynamics", "Electromagnetism"] },
          { name: "Suriya", email: "suriya@example.com", subjects: ["Machine Learning", "Artificial Intelligence"] },
          { name: "Bavani", email: "bavani@example.com", subjects: ["Database Systems", "Operating Systems"] },
      ];
      facultiesData.forEach(data => {
        const facultyDoc = doc(collection(db, "faculties"));
        batch.set(facultyDoc, data);
      });

      const subjectsData = [
        { name: "Calculus", code: "MAT101", credits: 4 },
        { name: "Linear Algebra", code: "MAT201", credits: 3 },
        { name: "Quantum Physics", code: "PHY301", credits: 4 },
        { name: "Classical Mech.", code: "PHY101", credits: 4 },
        { name: "Data Structures", code: "CS201", credits: 4 },
        { name: "Algorithms", code: "CS301", credits: 4 },
        { name: "Organic Chem.", code: "CHE201", credits: 4 },
        { name: "Biochemistry", code: "CHE302", credits: 4 },
        { name: "Thermodynamics", code: "PHY202", credits: 3 },
        { name: "Electromagnetism", code: "PHY201", credits: 4 },
        { name: "Machine Learning", code: "CS401", credits: 3 },
        { name: "AI", code: "CS402", credits: 3 },
        { name: "Database Systems", code: "CS305", credits: 3 },
        { name: "Operating Sys.", code: "CS304", credits: 3 },
      ];
      subjectsData.forEach(data => batch.set(doc(collection(db, "subjects")), data));

      const roomsData = [
        { name: "Room A1", capacity: 60, type: "Lecture Hall" },
        { name: "Room A2", capacity: 60, type: "Lecture Hall" },
        { name: "Room B1", capacity: 60, type: "Lecture Hall" },
        { name: "Lab C1", capacity: 30, type: "Lab" },
        { name: "Lab C2", capacity: 30, type: "Lab" },
      ];
      roomsData.forEach(data => batch.set(doc(collection(db, "rooms")), data));

      const batchesData = [
        { name: "CS Batch 1", strength: 55 },
        { name: "Physics Batch 1", strength: 50 },
        { name: "Math Batch 1", strength: 45 },
      ];
      batchesData.forEach(data => batch.set(doc(collection(db, "batches")), data));

      await batch.commit();

      toast({
        title: "Database Seeded!",
        description: "Your database has been populated with the new data.",
      });
    } catch (error) {
      console.error("Error seeding database: ", error);
      toast({
        title: "Error",
        description: "Could not seed the database.",
        variant: "destructive",
      });
    } finally {
      setIsSeeding(false);
    }
  };


  const saveTimetable = async (batchedGrid: BatchedTimetable, days: number, periods: number) => {
    try {
      const savableTimetable: Record<string, Record<string, (TimetableSlot | null)[]>> = {};
      for (const batchName in batchedGrid) {
        savableTimetable[batchName] = {};
        batchedGrid[batchName].forEach((daySlots, dayIndex) => {
          const serializableDaySlots = daySlots.map(slot => slot ? { ...slot } : null);
          savableTimetable[batchName][`day${dayIndex}`] = serializableDaySlots;
        });
      }

      await setDoc(doc(db, "timetables", "latest"), {
        timetable: savableTimetable,
        createdAt: new Date(),
        daysPerWeek: days,
        periodsPerDay: periods,
        batches: Object.keys(batchedGrid),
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

  const handleSearchResult = (item: SearchResult) => {
    if (item.type === 'Faculties') {
      setSelectedFaculty(item as Faculty);
      setIsFacultyDetailOpen(true);
    } else {
      setActiveNav(item.type);
      setHighlightedItemId(item.id);
      setTimeout(() => setHighlightedItemId(null), 2000);
    }
  };

  const handleLogout = async () => {
    await auth.signOut();
    router.push('/login');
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
            warnings={generationResult.warnings}
            daysPerWeek={generationResult.daysPerWeek}
            periodsPerDay={generationResult.periodsPerDay}
            batches={generationResult.batches}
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
        return (
          <div className="space-y-6">
            <DashboardStats />
            <Button onClick={seedDatabase} disabled={isSeeding}>
              <Database className="mr-2 h-4 w-4" />
              {isSeeding ? "Seeding..." : "Seed Database with Test Data"}
            </Button>
          </div>
        );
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
      case "Leave Requests":
        return <LeaveRequestManager />;
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <p className="text-2xl text-muted-foreground">{activeNav} section coming soon.</p>
          </div>
        );
    }
  };

  if (loading || !user || userRole !== 'Admin') {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <aside className="fixed left-0 top-0 z-40 flex h-full w-16 flex-col items-center justify-between border-r border-border bg-card/50 backdrop-blur-sm py-4">
          <div>
            <div className="p-2 mb-4">
              <Calendar className="h-8 w-8 text-primary" />
            </div>
            <nav className="flex flex-col items-center gap-2">
              {(Object.keys(navIcons) as NavItem[]).map((item) => {
                const Icon = navIcons[item];
                const handleNavClick = () => {
                    setActiveNav(item);
                };
                return (
                  <Button
                    key={item}
                    variant={activeNav === item ? "secondary" : "ghost"}
                    size="icon"
                    className="rounded-lg transition-all duration-300 hover:scale-110 relative"
                    onClick={handleNavClick}
                    aria-label={item}
                  >
                    <Icon className="h-5 w-5" />
                    {item === "Leave Requests" && pendingLeaveCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-xs text-destructive-foreground">
                            {pendingLeaveCount}
                        </span>
                    )}
                  </Button>
                );
              })}
            </nav>
          </div>
        </aside>

        <div className="flex flex-1 flex-col ml-16">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/50 backdrop-blur-sm px-6">
            <h1 className="text-2xl font-bold text-primary">{activeNav}</h1>
            <div className="flex items-center gap-4">
              <GlobalSearch onResultClick={handleSearchResult} />
              <Button variant="ghost" size="icon" className="rounded-full">
                <Bell className="h-5 w-5" />
                <span className="sr-only">Notifications</span>
              </Button>
               <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>
                        {userProfile?.name ? userProfile.name.charAt(0).toUpperCase() : <User />}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="flex flex-col items-start">
                    <p className="font-medium">{userProfile?.name}</p>
                    <p className="text-xs text-muted-foreground">{userProfile?.email}</p>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 overflow-auto p-6">
            <div className="transition-all duration-500 h-full">
              {renderContent()}
            </div>
          </main>
        </div>
      </div>
      {selectedFaculty && (
          <FacultyDetailDialog
              faculty={selectedFaculty}
              isOpen={isFacultyDetailOpen}
              onOpenChange={setIsFacultyDetailOpen}
          />
      )}
    </>
  );
}
