"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Faculty } from "@/lib/types";

interface FacultyDetailDialogProps {
  faculty: Faculty;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function FacultyDetailDialog({ faculty, isOpen, onOpenChange }: FacultyDetailDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-card/80 backdrop-blur-sm border-primary/50">
        <DialogHeader>
          <DialogTitle className="text-2xl text-primary font-bold">{faculty.name}</DialogTitle>
          <DialogDescription>
            {faculty.email}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <h4 className="font-semibold text-lg text-foreground">Subjects Taught</h4>
          <div className="flex flex-wrap gap-2">
            {faculty.subjects.map((subject) => (
              <Badge key={subject} variant="secondary" className="text-base px-3 py-1">{subject}</Badge>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
