
"use client";

import { useState, useEffect } from "react";
import { collection, onSnapshot, doc, query, where, Timestamp, addDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { Loader2, Calendar, Bell, Home, LogOut, CheckCircle2, XCircle, Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { type TimetableSlot, type Faculty, type LeaveRequest } from "@/lib/types";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const StatusIcon = ({ status }: { status: LeaveRequest['status'] }) => {
    switch (status) {
        case 'approved':
            return <CheckCircle2 className="h-5 w-5 text-green-500" />;
        case 'rejected':
            return <XCircle className="h-5 w-5 text-red-500" />;
        case 'pending':
            return <Hourglass className="h-5 w-5 text-yellow-500" />;
        default:
            return null;
    }
};

export default function FacultyDashboardPage() {
  const [faculty, setFaculty] = useState<Faculty | null>(null);
  const [timetable, setTimetable] = useState<(TimetableSlot | null)[][]>([]);
  const [leaveHistory, setLeaveHistory] = useState<LeaveRequest[]>([]);
  const [days, setDays] = useState(0);
  const [periods, setPeriods] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);

  const router = useRouter();
  const { toast } = useToast();
  const { user, userRole, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/login');
      } else if (userRole !== 'Faculty') {
        router.push('/');
      }
    }
  }, [user, userRole, loading, router]);

  useEffect(() => {
    if (!user) return;

    // Fetch the faculty profile linked to the logged-in user's UID
    const unsubFaculty = onSnapshot(doc(db, "faculties", user.uid), (docSnap) => {
        if (docSnap.exists()) {
            setFaculty({ id: docSnap.id, ...docSnap.data() } as Faculty);
        } else {
            console.error("No faculty profile found for this user.");
            setFaculty(null);
        }
    });
    
    // Fetch leave history for the logged-in faculty
    const q = query(collection(db, "leave_requests"), where("facultyId", "==", user.uid));
    const unsubLeaveHistory = onSnapshot(q, (snapshot) => {
        const history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LeaveRequest));
        history.sort((a, b) => (b.requestedAt as any).seconds - (a.requestedAt as any).seconds); // Sort by most recent
        setLeaveHistory(history);
    });

    return () => {
        unsubFaculty();
        unsubLeaveHistory();
    };

  }, [user]);
  
  useEffect(() => {
    if (!faculty) {
        setTimetable([]);
        return;
    };
  
    const unsubTimetable = onSnapshot(doc(db, "timetables", "latest"), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const fullTimetable = data.timetable;
        const daysPerWeek = data.daysPerWeek;
        const periodsPerDay = data.periodsPerDay;
  
        setDays(daysPerWeek);
        setPeriods(periodsPerDay);
  
        const personalTimetable: (TimetableSlot | null)[][] = Array(daysPerWeek).fill(null).map(() => Array(periodsPerDay).fill(null));
  
        for (const batchName in fullTimetable) {
          for (let day = 0; day < daysPerWeek; day++) {
             const daySlots = fullTimetable[batchName]?.[`day${day}`] || [];
            for (let period = 0; period < periodsPerDay; period++) {
              const slot = daySlots[period];
              if (slot && slot.faculty === faculty.name) {
                personalTimetable[day][period] = { ...slot, day, period };
              }
            }
          }
        }
        setTimetable(personalTimetable);
      } else {
        setTimetable([]);
      }
    });
  
    return () => unsubTimetable();
  }, [faculty]);

  const handleLeaveRequest = async (slot: TimetableSlot) => {
    if (!faculty) return;
    const slotIdentifier = `${slot.day}-${slot.period}`;
    setIsSubmitting(slotIdentifier);
    try {
        const newLeaveRequest: Omit<LeaveRequest, 'id'> = {
            facultyId: faculty.id,
            facultyName: faculty.name,
            subject: slot.subject,
            batch: slot.batch,
            day: slot.day,
            period: slot.period,
            requestedAt: Timestamp.now(),
            status: 'pending',
        };
        
        await addDoc(collection(db, "leave_requests"), newLeaveRequest);

        toast({
            title: "Leave Request Submitted",
            description: "Your request has been sent to the admin for approval.",
        });
        
    } catch (error) {
        console.error("Error submitting leave request:", error);
        toast({
            title: "Error",
            description: "An unexpected error occurred. Please try again.",
            variant: "destructive",
        });
    } finally {
        setIsSubmitting(null);
    }
  };

  const handleLogout = async () => {
    await auth.signOut();
    router.push('/login');
  };

  if (loading || !user || userRole !== 'Faculty') {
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
                    <Button variant="secondary" size="icon" className="rounded-lg" onClick={() => router.push('/faculty-dashboard')}>
                        <Home className="h-5 w-5" />
                    </Button>
                </nav>
            </div>
        </aside>

        <div className="flex flex-1 flex-col ml-16">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/50 backdrop-blur-sm px-6">
                <h1 className="text-2xl font-bold text-primary">Faculty Dashboard</h1>
                 <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" className="rounded-full">
                        <Bell className="h-5 w-5" />
                    </Button>
                     <Button 
                        variant="ghost" 
                        size="icon"
                        className="rounded-full" 
                        onClick={handleLogout}
                        aria-label="Logout"
                      >
                        <LogOut className="h-5 w-5" />
                    </Button>
                </div>
            </header>
            
            <main className="flex-1 overflow-auto p-6 space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>{faculty ? `${faculty.name}'s Weekly Timetable` : 'Loading Timetable...'}</CardTitle>
                        <CardDescription>View scheduled classes and request leave.</CardDescription>
                    </CardHeader>
                    <CardContent>
                       {!faculty ? (
                         <div className="flex justify-center items-center h-64">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                       ) : timetable.length === 0 ? (
                         <div className="text-center text-muted-foreground py-16">
                            No timetable has been generated yet, or you have no classes scheduled.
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

                <Card>
                    <CardHeader>
                        <CardTitle>Leave History</CardTitle>
                        <CardDescription>View the status of your past leave requests.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-lg border">
                           <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Requested On</TableHead>
                                        <TableHead>Class Details</TableHead>
                                        <TableHead>Substitute</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {leaveHistory.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center">
                                                You have not made any leave requests.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        leaveHistory.map(req => (
                                            <TableRow key={req.id}>
                                                <TableCell>
                                                    {req.requestedAt ? new Date((req.requestedAt as any).seconds * 1000).toLocaleString() : 'N/A'}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="font-medium">{req.subject}</div>
                                                    <div className="text-sm text-muted-foreground">
                                                        {`Day ${req.day + 1}, Period ${req.period + 1} for ${req.batch}`}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {req.substituteName || 'N/A'}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={
                                                        req.status === 'approved' ? 'default' :
                                                        req.status === 'rejected' ? 'destructive' : 'secondary'
                                                    } className="capitalize flex items-center gap-2">
                                                        <StatusIcon status={req.status} />
                                                        {req.status}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
     </div>
  );
}
