
"use client";

import type { Faculty } from "@/lib/types";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, addDoc, deleteDoc, doc } from "firebase/firestore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PlusCircle, Trash2, Loader2, Pencil } from "lucide-react";
import { ScrollArea } from "./ui/scroll-area";
import { Skeleton } from "./ui/skeleton";
import { cn } from "@/lib/utils";
import { EditFacultyDialog } from "./edit-faculty-dialog";

const facultyFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Invalid email address."),
  subjects: z.string().min(1, "At least one subject is required."),
});

interface FacultiesManagerProps {
  highlightedId?: string | null;
}

export function FacultiesManager({ highlightedId }: FacultiesManagerProps) {
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "faculties"), (snapshot) => {
      const facultiesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Faculty[];
      setFaculties(facultiesData);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const form = useForm<z.infer<typeof facultyFormSchema>>({
    resolver: zodResolver(facultyFormSchema),
    defaultValues: {
      name: "",
      email: "",
      subjects: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof facultyFormSchema>) => {
    try {
      await addDoc(collection(db, "faculties"), {
        name: values.name,
        email: values.email,
        subjects: values.subjects.split(',').map(s => s.trim()).filter(Boolean),
      });
      form.reset();
      setShowAddForm(false);
    } catch (error) {
      console.error("Error adding faculty: ", error);
    }
  };

  const deleteFaculty = async (id: string) => {
    try {
      await deleteDoc(doc(db, "faculties", id));
    } catch (error) {
      console.error("Error deleting faculty: ", error);
    }
  };

  return (
    <>
    <Card className="h-full flex flex-col bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Faculty Management</CardTitle>
          <CardDescription>View, add, and manage faculty members.</CardDescription>
        </div>
        <Button onClick={() => setShowAddForm(!showAddForm)} size="sm" className="transition-all hover:scale-105">
          <PlusCircle className="mr-2 h-4 w-4" />
          {showAddForm ? 'Cancel' : 'Add Faculty'}
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col flex-grow">
        {showAddForm && (
          <Card className="mb-6 bg-secondary/50 border-secondary">
            <CardHeader>
              <CardTitle>Add New Faculty</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  </div>
                  <FormField
                    control={form.control}
                    name="subjects"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subjects</FormLabel>
                        <FormControl>
                          <Input placeholder="Math, Science, History" {...field} />
                        </FormControl>
                          <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
                      <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Faculty
                      </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        <div className="rounded-lg border border-border/50 overflow-hidden flex-grow">
          <ScrollArea className="h-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Subjects</TableHead>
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
                ) : faculties.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      No faculties found. Add one to get started.
                    </TableCell>
                  </TableRow>
                ) : (
                  faculties.map((faculty) => (
                    <TableRow 
                      key={faculty.id}
                      className={cn(highlightedId === faculty.id && "bg-primary/20 animate-pulse duration-2000")}
                    >
                      <TableCell className="font-medium">{faculty.name}</TableCell>
                      <TableCell className="text-muted-foreground">{faculty.email}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {faculty.subjects.map(subject => (
                            <Badge key={subject} variant="secondary">{subject}</Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => setEditingFaculty(faculty)}>
                           <Pencil className="h-4 w-4 text-primary" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteFaculty(faculty.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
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

    {editingFaculty && (
        <EditFacultyDialog
            faculty={editingFaculty}
            isOpen={!!editingFaculty}
            onOpenChange={(isOpen) => !isOpen && setEditingFaculty(null)}
        />
    )}
    </>
  );
}
