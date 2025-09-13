"use client";

import { useEffect, useState } from "react";
import { getConflictSuggestions } from "@/lib/actions";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Swords, Wand2 } from "lucide-react";
import { Skeleton } from "./ui/skeleton";

interface ConflictResolverProps {
  conflicts: string;
  onRerun: () => void;
}

export function ConflictResolver({ conflicts, onRerun }: ConflictResolverProps) {
  const [suggestions, setSuggestions] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSuggestions = async () => {
      setIsLoading(true);
      const result = await getConflictSuggestions(conflicts);
      setSuggestions(result);
      setIsLoading(false);
    };

    if (conflicts) {
      fetchSuggestions();
    }
  }, [conflicts]);

  return (
    <div className="flex flex-col h-full items-center justify-center">
      <Card className="w-full max-w-2xl bg-card/50 backdrop-blur-sm border-border/50 shadow-lg transition-all hover:shadow-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Swords className="h-6 w-6 text-destructive" />
            <span>Unable to Generate Timetable</span>
          </CardTitle>
          <CardDescription>
            The provided constraints resulted in conflicts that could not be automatically resolved.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <AlertTitle>Detected Conflicts</AlertTitle>
            <AlertDescription>{conflicts}</AlertDescription>
          </Alert>

          <Alert className="bg-secondary/50 border-secondary">
            <Wand2 className="h-4 w-4 text-primary" />
            <AlertTitle className="text-primary">AI-Powered Suggestions</AlertTitle>
            <AlertDescription>
              {isLoading ? (
                <div className="space-y-2 mt-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{suggestions}</p>
              )}
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter>
          <Button onClick={onRerun} className="w-full transition-all hover:scale-105">
            Adjust Inputs &amp; Rerun
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
