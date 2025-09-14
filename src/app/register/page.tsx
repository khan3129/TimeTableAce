
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, writeBatch, getDoc, updateDoc, collection, query, where, getDocs, deleteDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"Admin" | "Faculty">("Faculty");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // 1. Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const batch = writeBatch(db);

      // 2. Create the user's role document in the 'users' collection
      const userDocRef = doc(db, "users", user.uid);
      batch.set(userDocRef, {
        uid: user.uid,
        email: user.email,
        name: name,
        role: role,
      });

      // 3. If the role is Faculty, link or create their profile
      if (role === "Faculty") {
        // Check if a faculty document with this email already exists (from seeding or admin creation)
        const facultiesRef = collection(db, "faculties");
        const q = query(facultiesRef, where("email", "==", user.email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          // A pre-seeded/admin-created profile exists. We will use its data.
          const existingDoc = querySnapshot.docs[0];
          const existingData = existingDoc.data();
          
          // Create the new faculty document with the correct UID (from Auth)
          const facultyDocRef = doc(db, "faculties", user.uid);
          batch.set(facultyDocRef, {
              name: existingData.name || name, // Prefer existing name from seed
              email: user.email,
              subjects: existingData.subjects || [], // Copy subjects from seed
          });

          // Delete the old, randomly-ID'd document to prevent orphans
          batch.delete(existingDoc.ref);

        } else {
           // No pre-existing profile, so create a new one using the UID as the document ID.
           const facultyDocRef = doc(db, "faculties", user.uid);
            batch.set(facultyDocRef, {
                name: name,
                email: user.email,
                subjects: [], // Initially empty, admin can assign subjects later
            });
        }
      }
      
      await batch.commit();

      // 4. Redirect based on role
      toast({
        title: "Registration Successful",
        description: "Redirecting to your dashboard...",
      });

      if (role === "Admin") {
        router.push("/");
      } else {
        router.push("/faculty-dashboard");
      }
    } catch (error: any) {
      console.error(error);
      let errorMessage = "An unexpected error occurred. Please try again.";
      if (error.code === 'auth/email-already-in-use') {
          errorMessage = "This email is already registered. Please login.";
      } else if (error.code === 'auth/weak-password') {
          errorMessage = "Password should be at least 6 characters long.";
      }
      toast({
        title: "Registration Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="mx-auto max-w-sm w-full bg-card/50 backdrop-blur-sm border-border/50 shadow-lg transition-all hover:shadow-primary/20">
        <CardHeader>
          <CardTitle className="text-xl">Sign Up</CardTitle>
          <CardDescription>
            Enter your information to create an account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignUp} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input 
                id="name" 
                placeholder="John Doe" 
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
             <div className="grid gap-2">
                <Label htmlFor="role">Role</Label>
                 <Select onValueChange={(value) => setRole(value as "Admin" | "Faculty")} defaultValue={role}>
                    <SelectTrigger id="role">
                        <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="Faculty">Faculty</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create an account
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            Already have an account?{" "}
            <a href="/login" className="underline">
              Sign in
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
