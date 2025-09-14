
"use client";

import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { BatchedTimetable, TimetableGrid } from "@/lib/types";
import { Button } from "./ui/button";
import { AlertTriangle, Download } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { ScrollArea } from "./ui/scroll-area";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface TimetableDisplayProps {
  timetable: BatchedTimetable;
  warnings: string[];
  daysPerWeek: number;
  periodsPerDay: number;
  batches: string[];
}

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function TimetableDisplay({ timetable, warnings, daysPerWeek, periodsPerDay, batches }: TimetableDisplayProps) {

  const handleExportCsv = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Batch,Day,Period,Subject,Faculty,Room\n"; // Header

    for (const batchName of batches) {
        const grid = timetable[batchName];
        for (let day = 0; day < daysPerWeek; day++) {
            for (let period = 0; period < periodsPerDay; period++) {
                const slot = grid[day]?.[period];
                if (slot) {
                    const row = [
                        batchName,
                        daysOfWeek[day],
                        `Period ${period + 1}`,
                        `"${slot.subject}"`,
                        `"${slot.faculty}"`,
                        `"${slot.room}"`
                    ].join(",");
                    csvContent += row + "\n";
                }
            }
        }
    }
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "timetable.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!batches || batches.length === 0) {
    return (
        <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">No timetable data available.</p>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight text-primary">Generated Timetable</h2>
        <Button onClick={handleExportCsv} variant="outline" size="sm" className="transition-all hover:scale-105">
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {warnings.length > 0 && (
        <Alert variant="default" className="bg-accent/20 border-accent/50">
          <AlertTriangle className="h-4 w-4 text-accent" />
          <AlertTitle className="text-accent">Scheduling Compromises</AlertTitle>
          <AlertDescription className="text-accent/80">
            A viable timetable was generated, but with the following compromises:
            <ul className="list-disc pl-5 mt-2">
              {warnings.map((warning, index) => <li key={index}>{warning}</li>)}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      
      <Tabs defaultValue={batches[0]} className="flex flex-col flex-grow">
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {batches.map(batch => (
                 <TabsTrigger key={batch} value={batch}>{batch}</TabsTrigger>
            ))}
        </TabsList>
        {batches.map(batch => (
            <TabsContent key={batch} value={batch} className="flex-grow mt-4">
                 <BatchTimetableGrid grid={timetable[batch]} daysPerWeek={daysPerWeek} periodsPerDay={periodsPerDay} />
            </TabsContent>
        ))}
      </Tabs>

    </div>
  );
}


interface BatchTimetableGridProps {
    grid: TimetableGrid;
    daysPerWeek: number;
    periodsPerDay: number;
}

function BatchTimetableGrid({ grid, daysPerWeek, periodsPerDay }: BatchTimetableGridProps) {
    const [flippedCard, setFlippedCard] = useState<string | null>(null);
    
    const handleCardClick = (day: number, period: number) => {
        const cardId = `${day}-${period}`;
        setFlippedCard(flippedCard === cardId ? null : cardId);
    };

    return (
        <div className="flex-grow rounded-lg border border-border/50 bg-card/50 backdrop-blur-sm shadow-lg overflow-hidden h-full">
            <ScrollArea className="h-full">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead className="w-[120px]">Period</TableHead>
                    {daysOfWeek.slice(0, daysPerWeek).map(day => (
                    <TableHead key={day}>{day}</TableHead>
                    ))}
                </TableRow>
                </TableHeader>
                <TableBody>
                {[...Array(periodsPerDay)].map((_, period) => (
                    <TableRow key={period}>
                    <TableCell className="font-medium">Period {period + 1}</TableCell>
                    {[...Array(daysPerWeek)].map((_, day) => {
                        const slot = grid[day]?.[period];
                        const cardId = `${day}-${period}`;
                        const isFlipped = flippedCard === cardId;
                        return (
                        <TableCell key={day} className="p-1">
                            {slot ? (
                            <div 
                                className="relative [perspective:1000px] h-24 w-full cursor-pointer"
                                onClick={() => handleCardClick(day, period)}
                            >
                                <div 
                                className={cn(
                                    "absolute w-full h-full [transform-style:preserve-3d] transition-transform duration-500",
                                    isFlipped && "[transform:rotateY(180deg)]"
                                )}
                                >
                                {/* Front of card */}
                                <div className="absolute w-full h-full p-2 rounded-md bg-secondary text-secondary-foreground text-xs [backface-visibility:hidden] flex flex-col justify-center transition-all hover:scale-105 hover:shadow-primary/30">
                                    <p className="font-semibold">{slot.subject}</p>
                                    <p className="text-muted-foreground">{slot.faculty}</p>
                                </div>
                                {/* Back of card */}
                                <div className="absolute w-full h-full p-2 rounded-md bg-primary text-primary-foreground text-xs [backface-visibility:hidden] [transform:rotateY(180deg)] flex flex-col justify-center">
                                    <p><span className="font-semibold">Room:</span> {slot.room}</p>
                                    <p><span className="font-semibold">Batch:</span> {slot.batch}</p>
                                </div>
                                </div>
                            </div>
                            ) : (
                            <div className="h-24 w-full" /> // Empty cell
                            )}
                        </TableCell>
                        );
                    })}
                    </TableRow>
                ))}
                </TableBody>
            </Table>
            </ScrollArea>
        </div>
    );
}

    