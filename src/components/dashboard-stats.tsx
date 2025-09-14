
"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Building, Book, User } from "lucide-react"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts"
import { useFirestoreCount } from "@/hooks/use-firestore-count"
import { useFacultyWorkload, type FacultyWorkloadData } from "@/hooks/use-faculty-workload"
import { useRoomUtilization, type RoomUtilizationData } from "@/hooks/use-room-utilization"
import { Skeleton } from "./ui/skeleton"

export function DashboardStats() {
  const { count: facultiesCount, isLoading: isLoadingFaculties } = useFirestoreCount('faculties');
  const { count: roomsCount, isLoading: isLoadingRooms } = useFirestoreCount('rooms');
  const { count: subjectsCount, isLoading: isLoadingSubjects } = useFirestoreCount('subjects');
  const { count: batchesCount, isLoading: isLoadingBatches } = useFirestoreCount('batches');

  const { workloadData, isLoading: isLoadingWorkload } = useFacultyWorkload();
  const { utilizationData, isLoading: isLoadingUtilization } = useRoomUtilization();

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      <StatCard title="Total Faculties" value={facultiesCount} isLoading={isLoadingFaculties} icon={Users} />
      <StatCard title="Total Rooms" value={roomsCount} isLoading={isLoadingRooms} icon={Building} />
      <StatCard title="Total Subjects" value={subjectsCount} isLoading={isLoadingSubjects} icon={Book} />
      <StatCard title="Total Batches" value={batchesCount} isLoading={isLoadingBatches} icon={User} />
      
      <ChartCard 
        title="Faculty Workload (Classes/Week)" 
        data={workloadData} 
        dataKey="workload" 
        isLoading={isLoadingWorkload}
        yAxisFormatter={(value) => `${value}`}
      />
      <ChartCard 
        title="Room Utilization" 
        data={utilizationData} 
        dataKey="usage"
        isLoading={isLoadingUtilization}
        yAxisFormatter={(value) => `${value}%`}
      />
    </div>
  )
}

function StatCard({ title, value, isLoading, icon: Icon }: { title: string; value: number; isLoading: boolean; icon: React.ElementType }) {
  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg transition-all hover:scale-105 hover:shadow-primary/20">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-1/4" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
      </CardContent>
    </Card>
  )
}

interface ChartCardProps {
    title: string;
    data: FacultyWorkloadData[] | RoomUtilizationData[] | null;
    dataKey: string;
    isLoading: boolean;
    yAxisFormatter: (value: any) => string;
}

function ChartCard({ title, data, dataKey, isLoading, yAxisFormatter }: ChartCardProps) {
    return (
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg transition-all hover:shadow-primary/20 lg:col-span-2">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                  <div className="w-full h-[300px] flex items-center justify-center">
                    <Skeleton className="w-full h-full" />
                  </div>
                ) : !data || data.length === 0 ? (
                    <div className="w-full h-[300px] flex items-center justify-center text-muted-foreground">
                        Generate a timetable to see workload data.
                    </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={data}>
                          <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={yAxisFormatter} />
                          <Tooltip
                              contentStyle={{
                                  backgroundColor: "hsl(var(--background))",
                                  border: "1px solid hsl(var(--border))",
                                  color: "hsl(var(--foreground))"
                              }}
                              cursor={{ fill: "hsl(var(--primary) / 0.1)" }}
                          />
                          <Bar dataKey={dataKey} fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                  </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    )
}
