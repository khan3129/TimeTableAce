
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Loader2 } from "lucide-react";
import type { Faculty } from "@/lib/types";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";

const editFacultyFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Invalid email address."),
  subjects: z.string().min(1, "At least one subject is required."),
});

interface EditFacultyDialogProps {
  faculty: Faculty;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function EditFacultyDialog({ faculty, isOpen, onOpenChange }: EditFacultyDialogProps) {
  const { toast } = useToast();
  const form = useForm<z.infer<typeof editFacultyFormSchema>>({
    resolver: zodResolver(editFacultyFormSchema),
    defaultValues: {
      name: faculty.name,
      email: faculty.email,
      subjects: faculty.subjects.join(", "),
    },
  });

  const onSubmit = async (values: z.infer<typeof editFacultyFormSchema>) => {
    try {
      const facultyRef = doc(db, "faculties", faculty.id);
      await updateDoc(facultyRef, {
        name: values.name,
        email: values.email,
        subjects: values.subjects.split(',').map(s => s.trim()).filter(Boolean),
      });
      toast({
        title: "Faculty Updated",
        description: `${values.name}'s details have been successfully updated.`,
      });
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating faculty: ", error);
      toast({
        title: "Error",
        description: "Could not update faculty details. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-card/80 backdrop-blur-sm border-primary/50">
        <DialogHeader>
          <DialogTitle className="text-2xl text-primary font-bold">Edit Faculty</DialogTitle>
          <DialogDescription>
            Make changes to the faculty's details here. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Prof. Jane Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="jane.doe@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="subjects"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subjects (comma-separated)</FormLabel>
                  <FormControl>
                    <Input placeholder="Math, Science, History" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save changes
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
