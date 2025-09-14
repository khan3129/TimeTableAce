
"use client";

import { useState, useEffect } from "react";
import { collection, onSnapshot, doc, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { Loader2, Calendar, Bell, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { requestLeaveAndAssignSubstitute } from "@/lib/actions";
import { type TimetableSlot, type Faculty } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function FacultyDashboardPage() {
  const [allFaculties, setAllFaculties] = useState<Faculty[]>([]);
  const [selectedFacultyId, setSelectedFacultyId] = useState<string | null>(null);
  const [faculty, setFaculty] = useState<Faculty | null>(null);
  const [timetable, setTimetable] = useState<(TimetableSlot | null)[][]>([]);
  const [days, setDays] = useState(0);
  const [periods, setPeriods] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);

  const router = useRouter();
  const { toast } = useToast();

   useEffect(() => {
    const unsubscribeFaculties = onSnapshot(collection(db, "faculties"), (snapshot) => {
        const facultyList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Faculty));
        setAllFaculties(facultyList);
        if (!selectedFacultyId && facultyList.length > 0) {
            // Auto-select the first faculty if none is selected
            setSelectedFacultyId(facultyList[0].id);
        }
    });
    return () => unsubscribeFaculties();
  }, [selectedFacultyId]);


  useEffect(() => {
    if (selectedFacultyId) {
        const selected = allFaculties.find(f => f.id === selectedFacultyId) || null;
        setFaculty(selected);
    }
  }, [selectedFacultyId, allFaculties]);
  
  useEffect(() => {
    if (!faculty) {
        // Clear timetable if no faculty is selected
        setTimetable([]);
        setLoading(allFaculties.length > 0); // Still loading if there are faculties but none selected yet
        return;
    };
  
    setLoading(true);
    const unsubscribeTimetable = onSnapshot(doc(db, "timetables", "latest"), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const fullTimetable = data.timetable;
        const daysPerWeek = data.daysPerWeek;
        const periodsPerDay = data.periodsPerDay;
  
        setDays(daysPerWeek);
        setPeriods(periodsPerDay);
  
        const personalTimetable: (TimetableSlot | null)[][] = Array(daysPerWeek).fill(null).map(() => Array(periodsPerDay).fill(null));
  
        // Iterate through all batches to find classes for this faculty
        for (const batchName in fullTimetable) {
          const batchTimetable = fullTimetable[batchName];
          for (let day = 0; day < daysPerWeek; day++) {
            for (let period = 0; period < periodsPerDay; period++) {
              const slot = batchTimetable[day][period];
              if (slot && slot.faculty === faculty.name) {
                personalTimetable[day][period] = slot;
              }
            }
          }
        }
        setTimetable(personalTimetable);
      } else {
        setTimetable([]); // No timetable exists
      }
      setLoading(false);
    });
  
    return () => unsubscribeTimetable();
  }, [faculty, allFaculties]);

  const handleLeaveRequest = async (slot: TimetableSlot) => {
    if (!faculty) return;
    const slotIdentifier = `${slot.day}-${slot.period}`;
    setIsSubmitting(slotIdentifier);
    try {
        const result = await requestLeaveAndAssignSubstitute({
            facultyId: faculty.id,
            facultyName: faculty.name,
            subject: slot.subject,
            day: slot.day,
            period: slot.period,
        });

        if (result.success) {
            toast({
                title: "Substitute Assigned",
                description: `${result.substituteName} will take your class.`,
            });
        } else {
            toast({
                title: "Leave Request Failed",
                description: result.message,
                variant: "destructive",
            });
        }
    } catch (error) {
        toast({
            title: "Error",
            description: "An unexpected error occurred. Please try again.",
            variant: "destructive",
        });
    } finally {
        setIsSubmitting(null);
    }
  };


  if (loading && allFaculties.length === 0) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
     <div className="flex min-h-screen w-full bg-background text-foreground">
        <aside className="fixed left-0 top-0 z-40 flex h-full w-16 flex-col items-center justify-between border-r border-border bg-card/50 backdrop-blur-sm py-4">
            <div>
                 <div className="p-2 mb-4">
                    <Calendar className="h-8 w-8 text-primary" />
                </div>
                <nav className="flex flex-col items-center gap-2">
                    <Button variant="secondary" size="icon" className="rounded-lg" onClick={() => router.push('/')}>
                        <Home className="h-5 w-5" />
                    </Button>
                </nav>
            </div>
        </aside>

        <div className="flex flex-1 flex-col ml-16">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/50 backdrop-blur-sm px-6">
                <h1 className="text-2xl font-bold text-primary">Faculty Dashboard</h1>
                 <div className="flex items-center gap-4">
                    <Select onValueChange={setSelectedFacultyId} value={selectedFacultyId || ''}>
                        <SelectTrigger className="w-[280px]">
                            <SelectValue placeholder="Select a faculty member" />
                        </SelectTrigger>
                        <SelectContent>
                            {allFaculties.map(f => (
                                <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="rounded-full">
                        <Bell className="h-5 w-5" />
                    </Button>
                </div>
            </header>
            
            <main className="flex-1 overflow-auto p-6">
                <Card>
                    <CardHeader>
                        <CardTitle>{faculty ? `${faculty.name}'s Weekly Timetable` : 'Select a Faculty'}</CardTitle>
                        <CardDescription>View scheduled classes and manage leave requests.</CardDescription>
                    </CardHeader>
                    <CardContent>
                       {loading ? (
                            <div className="flex justify-center items-center h-64">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                       ) : !faculty ? (
                         <div className="text-center text-muted-foreground py-16">
                            Please select a faculty member to view their timetable.
                         </div>
                       ) : timetable.length === 0 ? (
                         <div className="text-center text-muted-foreground py-16">
                            No timetable has been generated yet, or this faculty has no classes scheduled.
                         </div>
                       ) : (
                        <div className="rounded-lg border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Period</TableHead>
                                        {daysOfWeek.slice(0, days).map(day => <TableHead key={day}>{day}</TableHead>)}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                     {[...Array(periods)].map((_, periodIndex) => (
                                        <TableRow key={periodIndex}>
                                            <TableCell className="font-medium">Period {periodIndex + 1}</TableCell>
                                            {[...Array(days)].map((_, dayIndex) => {
                                                const slot = timetable[dayIndex]?.[periodIndex];
                                                const slotIdentifier = `${dayIndex}-${periodIndex}`;
                                                return (
                                                    <TableCell key={dayIndex}>
                                                        {slot ? (
                                                            <div className="p-2 rounded-md bg-secondary/50 space-y-2">
                                                                <div className="font-semibold">{slot.subject}</div>
                                                                <div className="text-sm text-muted-foreground">
                                                                    Batch: <Badge variant="outline">{slot.batch}</Badge>
                                                                </div>
                                                                 <div className="text-sm text-muted-foreground">
                                                                    Room: <Badge variant="outline">{slot.room}</Badge>
                                                                </div>
                                                                <Button 
                                                                    size="sm" 
                                                                    className="w-full mt-2" 
                                                                    variant="outline"
                                                                    onClick={() => handleLeaveRequest(slot)}
                                                                    disabled={isSubmitting === slotIdentifier}
                                                                >
                                                                    {isSubmitting === slotIdentifier && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                                                    Request Leave
                                                                </Button>
                                                            </div>
                                                        ) : (
                                                            <div className="text-center text-muted-foreground">-</div>
                                                        )}
                                                    </TableCell>
                                                )
                                            })}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                       )}
                    </CardContent>
                </Card>
            </main>
        </div>
     </div>
  );
}

    