"use client";

import { Progress } from "@/components/ui/progress";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "./ui/alert";
import { Card, CardContent } from "./ui/card";

interface StatusDisplayProps {
  state: "generating" | "error";
  progress: number;
  error: string;
}

const statusMessages: { [key in StatusDisplayProps["state"]]: string } = {
  generating: "Generating Timetable...",
  error: "Generation Failed",
};

export function StatusDisplay({ state, progress, error }: StatusDisplayProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full">
      <Card className="w-full max-w-md bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
        <CardContent className="pt-6">
          {state === "generating" && (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">{statusMessages[state]}</h2>
                <p className="text-muted-foreground">Please wait while we solve the constraints.</p>
              </div>
              <Progress value={progress} className="w-full" />
              <p className="text-sm text-muted-foreground">{progress.toFixed(0)}% Complete</p>
            </div>
          )}
          {state === "error" && (
            <Alert variant="destructive" className="max-w-md">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{statusMessages[state]}</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
