"use client";

import { useState } from "react";
import type { TimetableInput, TimetableGrid, GenerationResult } from "@/lib/types";
import { generateTimetable } from "@/lib/solver";
import { TimetableForm } from "@/components/timetable-form";
import { StatusDisplay } from "@/components/status-display";
import { ConflictResolver } from "@/components/conflict-resolver";
import { TimetableDisplay } from "@/components/timetable-display";
import { Logo } from "@/components/icons";
import { Separator } from "@/components/ui/separator";

type GenerationState = "idle" | "generating" | "success" | "conflict" | "error";

export default function Home() {
  const [generationState, setGenerationState] = useState<GenerationState>("idle");
  const [progress, setProgress] = useState(0);
  const [timetableData, setTimetableData] = useState<TimetableGrid | null>(null);
  const [timetableRooms, setTimetableRooms] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [conflicts, setConflicts] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleProgress = (value: number) => {
    setProgress(value);
  };

  const handleGenerate = async (data: TimetableInput) => {
    setIsGenerating(true);
    setGenerationState("generating");
    setProgress(0);
    setTimetableData(null);
    setConflicts("");
    setError("");

    const result: GenerationResult = await generateTimetable(data, handleProgress);

    switch (result.status) {
      case "success":
        setTimetableData(result.timetable);
        setTimetableRooms(result.rooms);
        setWarnings(result.warnings);
        setGenerationState("success");
        break;
      case "conflict":
        setConflicts(result.conflicts);
        setGenerationState("conflict");
        break;
      case "error":
        setError(result.message);
        setGenerationState("error");
        break;
    }
    setIsGenerating(false);
  };

  const handleRerun = () => {
    setGenerationState("idle");
    setProgress(0);
    setTimetableData(null);
    setConflicts("");
    setError("");
  };


  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6 py-4">
        <div className="flex items-center gap-2">
          <Logo className="h-8 w-8 text-primary" />
          <h1 className="text-2xl font-bold font-headline tracking-tight">
            TimeTableAce
          </h1>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 sm:px-6 sm:py-0 md:gap-8 lg:flex-row">
        <div className="grid flex-1 items-start gap-4 md:gap-8 lg:max-w-[400px] xl:max-w-[450px]">
          <TimetableForm onGenerate={handleGenerate} isGenerating={isGenerating} />
        </div>
        <div className="flex-1 rounded-xl border bg-card text-card-foreground shadow">
          <div className="p-6 h-full">
            {generationState === "idle" && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="text-2xl font-semibold">Welcome to TimeTableAce</div>
                <p className="text-muted-foreground mt-2">
                  Enter your resources on the left and click "Generate Timetable" to begin.
                </p>
              </div>
            )}
            {(generationState === "generating" || generationState === "error") && (
              <StatusDisplay state={generationState} progress={progress} error={error} />
            )}
            {generationState === "conflict" && (
              <ConflictResolver conflicts={conflicts} onRerun={handleRerun} />
            )}
            {generationState === "success" && timetableData && (
              <TimetableDisplay
                timetable={timetableData}
                rooms={timetableRooms}
                warnings={warnings}
                daysPerWeek={5} // Assuming 5 days, should be dynamic from form
                periodsPerDay={6} // Assuming 6 periods, should be dynamic from form
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
