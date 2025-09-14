
"use client";

import type { LeaveRequest } from "@/lib/types";
import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Skeleton } from "./ui/skeleton";
import { Loader2, Check, X } from "lucide-react";
import { handleLeaveRequestAction } from "@/lib/actions";
import { useToast } from "@/hooks/use-toast";

export function LeaveRequestManager() {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const q = query(collection(db, "leave_requests"), where("status", "==", "pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requestsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as LeaveRequest[];
      requestsData.sort((a, b) => (a.requestedAt as any).seconds - (b.requestedAt as any).seconds); // Sort by oldest first
      setRequests(requestsData);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);
  
  const handleAction = async (leaveRequestId: string, action: 'approve' | 'reject') => {
      setIsProcessing(leaveRequestId);
      try {
          const result = await handleLeaveRequestAction({ leaveRequestId, action });
          if (result.success) {
              toast({
                  title: `Request ${action === 'approve' ? 'Approved' : 'Rejected'}`,
                  description: result.message,
              });
          } else {
               toast({
                  title: `Action Failed`,
                  description: result.message,
                  variant: "destructive",
              });
          }
      } catch (error) {
          console.error("Error handling leave request action:", error);
          toast({
              title: "Error",
              description: "An unexpected error occurred. Please try again.",
              variant: "destructive",
          });
      } finally {
          setIsProcessing(null);
      }
  };

  return (
    <Card className="h-full flex flex-col bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
      <CardHeader>
        <CardTitle>Leave Request Management</CardTitle>
        <CardDescription>Review and process pending leave requests from faculty.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col flex-grow">
        <div className="rounded-lg border border-border/50 overflow-hidden flex-grow">
          <ScrollArea className="h-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Faculty Name</TableHead>
                  <TableHead>Requested On</TableHead>
                  <TableHead>Class Details</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      <Skeleton className="w-full h-8" />
                    </TableCell>
                  </TableRow>
                ) : requests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      No pending leave requests.
                    </TableCell>
                  </TableRow>
                ) : (
                  requests.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className="font-medium">{req.facultyName}</TableCell>
                       <TableCell className="text-muted-foreground">
                            {req.requestedAt ? new Date((req.requestedAt as any).seconds * 1000).toLocaleString() : 'N/A'}
                       </TableCell>
                      <TableCell>
                        <div className="font-medium">{req.subject}</div>
                        <div className="text-sm text-muted-foreground">
                            {`Day ${req.day + 1}, Period ${req.period + 1} for ${req.batch}`}
                        </div>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {isProcessing === req.id ? (
                            <Loader2 className="h-5 w-5 animate-spin inline-block" />
                        ) : (
                            <>
                                <Button variant="outline" size="icon" onClick={() => handleAction(req.id, 'approve')}>
                                    <Check className="h-4 w-4 text-green-500" />
                                </Button>
                                <Button variant="destructive" size="icon" onClick={() => handleAction(req.id, 'reject')}>
                                    <X className="h-4 w-4" />
                                </Button>
                            </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  );
}
