"use client";

import type { Room } from "@/lib/types";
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle, Trash2, Loader2 } from "lucide-react";
import { ScrollArea } from "./ui/scroll-area";
import { Badge } from "./ui/badge";
import { Skeleton } from "./ui/skeleton";
import { cn } from "@/lib/utils";

const roomFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  capacity: z.coerce.number().min(1, "Capacity must be at least 1."),
  type: z.enum(["Lecture Hall", "Lab", "Auditorium", "Seminar Room"]),
});

interface RoomsManagerProps {
  highlightedId?: string | null;
}

export function RoomsManager({ highlightedId }: RoomsManagerProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "rooms"), (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Room[];
      setRooms(roomsData);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const form = useForm<z.infer<typeof roomFormSchema>>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: {
      name: "",
      capacity: 1,
      type: "Lecture Hall",
    },
  });

  const onSubmit = async (values: z.infer<typeof roomFormSchema>) => {
    try {
      await addDoc(collection(db, "rooms"), {
        name: values.name,
        capacity: values.capacity,
        type: values.type,
      });
      form.reset();
      setShowAddForm(false);
    } catch (error) {
      console.error("Error adding room: ", error);
    }
  };

  const deleteRoom = async (id: string) => {
    try {
      await deleteDoc(doc(db, "rooms", id));
    } catch (error) {
      console.error("Error deleting room: ", error);
    }
  };

  return (
    <Card className="h-full flex flex-col bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Room Management</CardTitle>
          <CardDescription>View, add, and manage rooms and labs.</CardDescription>
        </div>
        <Button onClick={() => setShowAddForm(!showAddForm)} size="sm" className="transition-all hover:scale-105">
          <PlusCircle className="mr-2 h-4 w-4" />
          {showAddForm ? 'Cancel' : 'Add Room'}
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col flex-grow">
        {showAddForm && (
          <Card className="mb-6 bg-secondary/50 border-secondary">
            <CardHeader>
              <CardTitle>Add New Room</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Room Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Room 101" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="capacity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Capacity</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="60" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                      <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a room type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Lecture Hall">Lecture Hall</SelectItem>
                              <SelectItem value="Lab">Lab</SelectItem>
                              <SelectItem value="Auditorium">Auditorium</SelectItem>
                              <SelectItem value="Seminar Room">Seminar Room</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
                      <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Room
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
                  <TableHead>Type</TableHead>
                  <TableHead>Capacity</TableHead>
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
                ) : rooms.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      No rooms found. Add one to get started.
                    </TableCell>
                  </TableRow>
                ) : (
                  rooms.map((room) => (
                    <TableRow 
                      key={room.id}
                      className={cn(highlightedId === room.id && "bg-primary/20 animate-pulse duration-2000")}
                    >
                      <TableCell className="font-medium">{room.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{room.type}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{room.capacity}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => deleteRoom(room.id)}>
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
  );
}
