
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Info } from "lucide-react";

export type TimetableConstraints = z.infer<typeof formSchema>;

interface TimetableFormProps {
  onGenerate: (data: TimetableConstraints) => void;
  isGenerating: boolean;
  isLoadingResources: boolean;
}

const formSchema = z.object({
  periodsPerDay: z.coerce.number({invalid_type_error: "Must be a number"}).min(1, "At least 1 period").max(12, "At most 12 periods"),
  daysPerWeek: z.coerce.number({invalid_type_error: "Must be a number"}).min(1, "At least 1 day").max(7, "At most 7 days"),
});

export function TimetableForm({ onGenerate, isGenerating, isLoadingResources }: TimetableFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      periodsPerDay: 6,
      daysPerWeek: 5,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    onGenerate(values);
  }

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg transition-all hover:shadow-primary/20">
      <CardHeader>
        <CardTitle>Timetable Constraints</CardTitle>
        <CardDescription>
          Adjust the core constraints for timetable generation.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Heads Up!</AlertTitle>
              <AlertDescription>
                Faculties, rooms, batches, and subjects are now automatically fetched from their respective management sections.
              </AlertDescription>
            </Alert>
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
            
            <Button type="submit" className="w-full transition-all hover:scale-105" disabled={isGenerating || isLoadingResources}>
              {(isGenerating || isLoadingResources) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLoadingResources ? "Loading Resources..." : (isGenerating ? "Generating..." : "Generate Timetable")}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
