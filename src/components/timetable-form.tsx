"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { TimetableInput } from "@/lib/types";
import { Loader2 } from "lucide-react";

interface TimetableFormProps {
  onGenerate: (data: TimetableInput) => void;
  isGenerating: boolean;
}

const formSchema = z.object({
  faculties: z.string().min(1, "At least one faculty is required."),
  rooms: z.string().min(1, "At least one room is required."),
  batches: z.string().min(1, "At least one batch is required."),
  subjects: z.string().min(1, "At least one subject is required."),
  periodsPerDay: z.coerce.number({invalid_type_error: "Must be a number"}).min(1, "At least 1 period").max(12, "At most 12 periods"),
  daysPerWeek: z.coerce.number({invalid_type_error: "Must be a number"}).min(1, "At least 1 day").max(7, "At most 7 days"),
});

const parseStringToArray = (str: string) => str.split(',').map(s => s.trim()).filter(Boolean);

export function TimetableForm({ onGenerate, isGenerating }: TimetableFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      faculties: "Prof. Smith, Prof. Jones, Prof. Lee",
      rooms: "Room 101, Room 102",
      batches: "Batch A, Batch B",
      subjects: "Math, Science, History",
      periodsPerDay: 6,
      daysPerWeek: 5,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const formattedData: TimetableInput = {
      faculties: parseStringToArray(values.faculties),
      rooms: parseStringToArray(values.rooms),
      batches: parseStringToArray(values.batches),
      subjects: parseStringToArray(values.subjects),
      periodsPerDay: values.periodsPerDay,
      daysPerWeek: values.daysPerWeek,
    };
    onGenerate(formattedData);
  }

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg transition-all hover:shadow-primary/20">
      <CardHeader>
        <CardTitle>Resources &amp; Constraints</CardTitle>
        <CardDescription>
          Provide the inputs for timetable generation.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="subjects"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subjects</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Math, Science, History" {...field} />
                  </FormControl>
                  <FormDescription>Comma-separated list of subjects.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="faculties"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Faculties</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Prof. Smith, Prof. Jones" {...field} />
                  </FormControl>
                   <FormDescription>Comma-separated list of faculties.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="rooms"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rooms</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Room 101, Room 102, Lab A" {...field} />
                  </FormControl>
                   <FormDescription>Comma-separated list of rooms.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="batches"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Batches</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Batch A, Batch B" {...field} />
                  </FormControl>
                   <FormDescription>Comma-separated list of batches.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="periodsPerDay"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Periods / Day</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="daysPerWeek"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Days / Week</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <Button type="submit" className="w-full transition-all hover:scale-105" disabled={isGenerating}>
              {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isGenerating ? "Generating..." : "Generate Timetable"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
