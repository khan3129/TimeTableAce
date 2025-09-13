"use client";

import type { Subject } from "@/lib/types";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PlusCircle, Trash2 } from "lucide-react";
import { ScrollArea } from "./ui/scroll-area";

const initialSubjects: Subject[] = [
  { id: "1", name: "Introduction to Programming", code: "CS101", credits: 3 },
  { id: "2", name: "Data Structures", code: "CS201", credits: 4 },
  { id: "3", name: "Calculus I", code: "MATH101", credits: 4 },
  { id: "4", name: "Physics for Engineers", code: "PHY101", credits: 4 },
];

const subjectFormSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters."),
  code: z.string().min(2, "Code must be at least 2 characters."),
  credits: z.coerce.number().min(1, "Credits must be at least 1.").max(6, "Credits cannot exceed 6."),
});

export function SubjectsManager() {
  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects);
  const [showAddForm, setShowAddForm] = useState(false);

  const form = useForm<z.infer<typeof subjectFormSchema>>({
    resolver: zodResolver(subjectFormSchema),
    defaultValues: {
      name: "",
      code: "",
      credits: 1,
    },
  });

  const onSubmit = (values: z.infer<typeof subjectFormSchema>) => {
    const newSubject: Subject = {
      id: (subjects.length + 1).toString(),
      name: values.name,
      code: values.code,
      credits: values.credits,
    };
    setSubjects([...subjects, newSubject]);
    form.reset();
    setShowAddForm(false);
  };

  const deleteSubject = (id: string) => {
    setSubjects(subjects.filter(s => s.id !== id));
  };

  return (
    <div className="grid gap-6 md:grid-cols-1">
      <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Subject Management</CardTitle>
            <CardDescription>View, add, and manage course subjects.</CardDescription>
          </div>
          <Button onClick={() => setShowAddForm(!showAddForm)} size="sm" className="transition-all hover:scale-105">
            <PlusCircle className="mr-2 h-4 w-4" />
            {showAddForm ? 'Cancel' : 'Add Subject'}
          </Button>
        </CardHeader>
        <CardContent>
          {showAddForm && (
            <Card className="mb-6 bg-secondary/50 border-secondary">
              <CardHeader>
                <CardTitle>Add New Subject</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Subject Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Introduction to AI" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="code"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Subject Code</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., CS462" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="credits"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Credits</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="3" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                         <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
                        <Button type="submit">Save Subject</Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}

          <div className="rounded-lg border border-border/50 overflow-hidden">
            <ScrollArea className="h-[calc(100vh-25rem)]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subjects.map((subject) => (
                    <TableRow key={subject.id}>
                      <TableCell className="font-medium">{subject.name}</TableCell>
                      <TableCell className="text-muted-foreground">{subject.code}</TableCell>
                      <TableCell className="text-muted-foreground">{subject.credits}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => deleteSubject(subject.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
