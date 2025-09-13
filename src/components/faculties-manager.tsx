"use client";

import type { Faculty } from "@/lib/types";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PlusCircle, Trash2 } from "lucide-react";
import { ScrollArea } from "./ui/scroll-area";

const initialFaculties: Faculty[] = [
  { id: "1", name: "Prof. Smith", email: "smith@example.com", subjects: ["Math", "Physics"] },
  { id: "2", name: "Prof. Jones", email: "jones@example.com", subjects: ["History", "Literature"] },
  { id: "3", name: "Prof. Lee", email: "lee@example.com", subjects: ["Computer Science", "AI"] },
];

const facultyFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Invalid email address."),
  subjects: z.string().min(1, "At least one subject is required."),
});

export function FacultiesManager() {
  const [faculties, setFaculties] = useState<Faculty[]>(initialFaculties);
  const [showAddForm, setShowAddForm] = useState(false);

  const form = useForm<z.infer<typeof facultyFormSchema>>({
    resolver: zodResolver(facultyFormSchema),
    defaultValues: {
      name: "",
      email: "",
      subjects: "",
    },
  });

  const onSubmit = (values: z.infer<typeof facultyFormSchema>) => {
    const newFaculty: Faculty = {
      id: (faculties.length + 1).toString(),
      name: values.name,
      email: values.email,
      subjects: values.subjects.split(',').map(s => s.trim()).filter(Boolean),
    };
    setFaculties([...faculties, newFaculty]);
    form.reset();
    setShowAddForm(false);
  };

  const deleteFaculty = (id: string) => {
    setFaculties(faculties.filter(f => f.id !== id));
  };

  return (
    <div className="grid gap-6 md:grid-cols-1">
      <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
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
        <CardContent>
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
                        <Button type="submit">Save Faculty</Button>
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
                    <TableHead>Email</TableHead>
                    <TableHead>Subjects</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {faculties.map((faculty) => (
                    <TableRow key={faculty.id}>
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
                        <Button variant="ghost" size="icon" onClick={() => deleteFaculty(faculty.id)}>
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
