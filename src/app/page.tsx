
"use client";

import { useState, useEffect } from "react";
import { Bell, Book, Building, Calendar, Database, Home, Users, LogOut, UserCheck } from "lucide-react";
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
import { collection, onSnapshot, doc, setDoc, writeBatch, getDocs, getDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { GlobalSearch, type SearchResult } from "@/components/global-search";
import { FacultyDetailDialog } from "@/components/faculty-detail-dialog";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

type NavItem = "Dashboard" | "Faculties" | "Rooms" | "Batches" | "Subjects" | "Timetable" | "Faculty Dashboard";
type TimetableState = "form" | "generating" | "success" | "conflict" | "error";

const navIcons: Record<NavItem, React.ElementType> = {
  Dashboard: Home,
  Faculties: Users,
  Rooms: Building,
  Batches: Users,
  Subjects: Book,
  Timetable: Calendar,
  "Faculty Dashboard": UserCheck,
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

  // State for faculty detail dialog
  const [selectedFaculty, setSelectedFaculty] = useState<Faculty | null>(null);
  const [isFacultyDetailOpen, setIsFacultyDetailOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        // Check user role
        const userDocRef = doc(db, "users", user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists() && userDoc.data().role === 'Admin') {
          setIsAdmin(true);
        } else {
          // If not admin, redirect them from this page
          toast({ title: "Access Denied", description: "You must be an admin to view this page.", variant: "destructive" });
          router.push("/login");
        }
      } else {
        router.push("/login");
      }
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, [router, toast]);


  useEffect(() => {
    if (!user || !isAdmin) return; // Don't fetch if user isn't logged in or not admin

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
    };
  }, [user, isAdmin]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/login");
    } catch (error) {
      console.error("Error signing out:", error);
      toast({
        title: "Logout Failed",
        description: "An error occurred while signing out. Please try again.",
        variant: "destructive"
      });
    }
  };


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
        { name: "Khan", email: "khan@example.com", subjects: ["Math", "Physics"] },
        { name: "Gautham", email: "gautham@example.com", subjects: ["Science", "Biology"] },
        { name: "Maha", email: "maha@example.com", subjects: ["History"] },
        { name: "Selva", email: "selva@example.com", subjects: ["English"] },
        { name: "Bavani", email: "bavani@example.com", subjects: ["Chemistry"] },
        { name: "Ganesh", email: "ganesh@example.com", subjects: ["Computer Science"] },
        { name: "Reshma", email: "reshma@example.com", subjects: ["Physics", "Science"] },
        { name: "Iqbal", email: "iqbal@example.com", subjects: ["Math"] },
      ];
      facultiesData.forEach(data => batch.set(doc(collection(db, "faculties")), data));

      const subjectsData = [
        { name: "Math", code: "MAT101", credits: 3 },
        { name: "Science", code: "SCI101", credits: 3 },
        { name: "History", code: "HIS101", credits: 3 },
        { name: "English", code: "ENG101", credits: 3 },
        { name: "Physics", code: "PHY101", credits: 4 },
        { name: "Chemistry", code: "CHE101", credits: 4 },
        { name: "Biology", code: "BIO101", credits: 4 },
        { name: "Computer Science", code: "CS101", credits: 4 },
      ];
      subjectsData.forEach(data => batch.set(doc(collection(db, "subjects")), data));

      const roomsData = [
        { name: "Room 101", capacity: 40, type: "Lecture Hall" },
        { name: "Room 102", capacity: 50, type: "Lecture Hall" },
        { name: "Lab 1", capacity: 30, type: "Lab" },
        { name: "Lab 2", capacity: 30, type: "Lab" },
      ];
      roomsData.forEach(data => batch.set(doc(collection(db, "rooms")), data));

      const batchesData = [
        { name: "Batch A", strength: 40 },
        { name: "Batch B", strength: 50 },
        { name: "Batch C", strength: 45 },
      ];
      batchesData.forEach(data => batch.set(doc(collection(db, "batches")), data));

      await batch.commit();

      toast({
        title: "Database Seeded!",
        description: "Your database has been populated with initial data.",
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
      // Create a savable version of the timetable
      const savableTimetable: Record<string, (TimetableSlot | null)[][]> = {};
      for (const batchName in batchedGrid) {
        savableTimetable[batchName] = batchedGrid[batchName].map(day => 
          day.map(slot => slot ? { ...slot } : null)
        );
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
      // Reset highlight after a delay to allow for animation
      setTimeout(() => setHighlightedItemId(null), 2000);
    }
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
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <p className="text-2xl text-muted-foreground">{activeNav} section coming soon.</p>
          </div>
        );
    }
  };

  if (loadingAuth || !user || !isAdmin) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }


  return (
    <>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        {/* Sidebar */}
        <aside className="fixed left-0 top-0 z-40 flex h-full w-16 flex-col items-center justify-between border-r border-border bg-card/50 backdrop-blur-sm py-4">
          <div>
            <div className="p-2 mb-4">
              <Calendar className="h-8 w-8 text-primary" />
            </div>
            <nav className="flex flex-col items-center gap-2">
              {(Object.keys(navIcons) as NavItem[]).map((item) => {
                if (item === "Faculty Dashboard") return null;
                const Icon = navIcons[item];
                const handleNavClick = () => {
                    setActiveNav(item);
                };
                return (
                  <Button
                    key={item}
                    variant={activeNav === item ? "secondary" : "ghost"}
                    size="icon"
                    className="rounded-lg transition-all duration-300 hover:scale-110"
                    onClick={handleNavClick}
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
               <Button 
                variant="ghost" 
                size="icon" 
                className="rounded-full" 
                onClick={() => router.push('/faculty-dashboard')}
                aria-label="Faculty Dashboard"
              >
                <UserCheck className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="rounded-full" onClick={handleLogout}>
                <LogOut className="h-5 w-5" />
                <span className="sr-only">Logout</span>
              </Button>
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

    