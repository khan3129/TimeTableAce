"use client";

import type { Batch } from "@/lib/types";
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

const initialBatches: Batch[] = [
  { id: "1", name: "Computer Science 2024", strength: 60 },
  { id: "2", name: "Mechanical Eng. 2024", strength: 55 },
  { id: "3", name: "Electronics 2025", strength: 50 },
];

const batchFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  strength: z.coerce.number().min(1, "Strength must be at least 1."),
});

export function BatchesManager() {
  const [batches, setBatches] = useState<Batch[]>(initialBatches);
  const [showAddForm, setShowAddForm] = useState(false);

  const form = useForm<z.infer<typeof batchFormSchema>>({
    resolver: zodResolver(batchFormSchema),
    defaultValues: {
      name: "",
      strength: 1,
    },
  });

  const onSubmit = (values: z.infer<typeof batchFormSchema>) => {
    const newBatch: Batch = {
      id: (batches.length + 1).toString(),
      name: values.name,
      strength: values.strength,
    };
    setBatches([...batches, newBatch]);
    form.reset();
    setShowAddForm(false);
  };

  const deleteBatch = (id: string) => {
    setBatches(batches.filter(b => b.id !== id));
  };

  return (
    <div className="grid gap-6 md:grid-cols-1">
      <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Batch Management</CardTitle>
            <CardDescription>View, add, and manage student batches.</CardDescription>
          </div>
          <Button onClick={() => setShowAddForm(!showAddForm)} size="sm" className="transition-all hover:scale-105">
            <PlusCircle className="mr-2 h-4 w-4" />
            {showAddForm ? 'Cancel' : 'Add Batch'}
          </Button>
        </CardHeader>
        <CardContent>
          {showAddForm && (
            <Card className="mb-6 bg-secondary/50 border-secondary">
              <CardHeader>
                <CardTitle>Add New Batch</CardTitle>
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
                            <FormLabel>Batch Name</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Computer Science 2025" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="strength"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Student Strength</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="60" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                         <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
                        <Button type="submit">Save Batch</Button>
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
                    <TableHead>Strength</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batches.map((batch) => (
                    <TableRow key={batch.id}>
                      <TableCell className="font-medium">{batch.name}</TableCell>
                      <TableCell className="text-muted-foreground">{batch.strength}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => deleteBatch(batch.id)}>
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
