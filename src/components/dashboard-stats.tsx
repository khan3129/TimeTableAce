"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Building, Book, Percent } from "lucide-react"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts"
import { useFirestoreCount } from "@/hooks/use-firestore-count"
import { Skeleton } from "./ui/skeleton"

const facultyData = [
  { name: 'Prof. Smith', workload: 80 },
  { name: 'Prof. Jones', workload: 60 },
  { name: 'Prof. Lee', workload: 90 },
  { name: 'Prof. Doe', workload: 40 },
  { name: 'Prof. Day', workload: 75 },
]

const roomData = [
  { name: 'Room 101', usage: 95 },
  { name: 'Room 102', usage: 70 },
  { name: 'Lab A', usage: 85 },
  { name: 'Auditorium', usage: 50 },
]

export function DashboardStats() {
  const facultiesCount = useFirestoreCount('faculties');
  const roomsCount = useFirestoreCount('rooms');
  const subjectsCount = useFirestoreCount('subjects');
  const batchesCount = useFirestoreCount('batches');

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      <StatCard title="Total Faculties" value={facultiesCount} icon={Users} />
      <StatCard title="Total Rooms" value={roomsCount} icon={Building} />
      <StatCard title="Total Subjects" value={subjectsCount} icon={Book} />
      <StatCard title="Total Batches" value={batchesCount} icon={Users} />
      
      <ChartCard title="Faculty Workload" data={facultyData} dataKey="workload" />
      <ChartCard title="Room Utilization" data={roomData} dataKey="usage" />
    </div>
  )
}

function StatCard({ title, value, icon: Icon }: { title: string; value: number | null; icon: React.ElementType }) {
  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg transition-all hover:scale-105 hover:shadow-primary/20">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {value === null ? (
          <Skeleton className="h-8 w-1/4" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
      </CardContent>
    </Card>
  )
}

function ChartCard({ title, data, dataKey }: { title: string; data: any[]; dataKey: string }) {
    return (
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg transition-all hover:shadow-primary/20 lg:col-span-2">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data}>
                        <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} />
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
            </CardContent>
        </Card>
    )
}
