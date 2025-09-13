"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { TimetableGrid } from "@/lib/types";
import { Button } from "./ui/button";
import { AlertTriangle, Download } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { ScrollArea } from "./ui/scroll-area";

interface TimetableDisplayProps {
  timetable: TimetableGrid;
  rooms: string[];
  warnings: string[];
  daysPerWeek: number;
  periodsPerDay: number;
}

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function TimetableDisplay({ timetable, rooms, warnings, daysPerWeek, periodsPerDay }: TimetableDisplayProps) {
  
  const handleExportCsv = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    
    // Header row
    const headers = ["Period", ...daysOfWeek.slice(0, daysPerWeek)].join(",");
    csvContent += headers + "\r\n";

    // Data rows
    for (let period = 0; period < periodsPerDay; period++) {
      const row = [`Period ${period + 1}`];
      for (let day = 0; day < daysPerWeek; day++) {
        let cellContent = "";
        rooms.forEach((_, roomIndex) => {
          const slot = timetable[day]?.[period]?.[roomIndex];
          if (slot) {
            cellContent += `${slot.subject} - ${slot.faculty} (${slot.batch}) @ ${slot.room}; `;
          }
        });
        row.push(`"${cellContent.slice(0, -2)}"`); // Wrap in quotes and remove trailing '; '
      }
      csvContent += row.join(",") + "\r\n";
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "timetable.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Generated Timetable</h2>
          <p className="text-muted-foreground">Here is the optimal schedule based on your inputs.</p>
        </div>
        <Button onClick={handleExportCsv} variant="outline" size="sm">
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {warnings.length > 0 && (
        <Alert variant="default" className="mb-4 bg-accent/20 border-accent/50">
          <AlertTriangle className="h-4 w-4 text-accent-foreground" />
          <AlertTitle className="text-accent-foreground">Scheduling Compromises</AlertTitle>
          <AlertDescription className="text-accent-foreground/80">
            A viable timetable was generated, but with the following compromises:
            <ul className="list-disc pl-5 mt-2">
              {warnings.map((warning, index) => <li key={index}>{warning}</li>)}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      
      <ScrollArea className="flex-grow rounded-md border">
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
                {[...Array(daysPerWeek)].map((_, day) => (
                  <TableCell key={day}>
                    <div className="flex flex-col gap-2">
                      {rooms.map((_, roomIndex) => {
                        const slot = timetable[day]?.[period]?.[roomIndex];
                        if (slot) {
                          return (
                            <div key={roomIndex} className="p-2 rounded-md bg-secondary text-secondary-foreground text-xs">
                              <p className="font-semibold">{slot.subject}</p>
                              <p className="text-muted-foreground">{slot.faculty} ({slot.batch})</p>
                              <p className="text-muted-foreground italic">@ {slot.room}</p>
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  );
}
