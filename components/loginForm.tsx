"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useDispatch, useSelector } from "react-redux"
import { setRole } from "@/redux/slices/roleSlice"
import { loginUser } from "@/redux/actions/auth"
import { AppDispatch, RootState } from "@/redux/store"
import { useRouter } from "next/navigation"  
import { toast } from "sonner"

export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  const router = useRouter()  
  const dispatch = useDispatch<AppDispatch>()
  
  const role = useSelector((state: RootState) => state.role.role)
  const { loading, error, success } = useSelector((state: RootState) => state.auth)

  useEffect(() => {
    const savedRole = localStorage.getItem("userRole")
    if (savedRole === "admin" || savedRole === "buildingManager") {
      dispatch(setRole(savedRole))
    }
  }, [dispatch])

  useEffect(() => {
    if (role) {
      localStorage.setItem("userRole", role)
    } else {
      localStorage.removeItem("userRole") 
    }
  }, [role])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!role) {
      toast.error("Please select a role")
      return
    }

    await dispatch(loginUser({ email, password }))
  }

  useEffect(() => {
    if (success) {
      toast.success("Login successful!")
      router.push("/admin/overview")
    }
  }, [success, router])

  useEffect(() => {
    if (error) {
      toast.error(error)
    }
  }, [error])

  return (
    <main className="relative h-screen w-full flex items-center justify-center overflow-hidden">
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0"
        style={{ backgroundImage: "url('/bg.jpg')" }}
      />

      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-10"></div>

      <div className="relative z-20 w-full flex justify-center">
        <Card className="w-full max-w-md p-6 shadow-2xl border-0 bg-white/90 backdrop-blur-md">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2 text-center">Welcome</h1>
            <p className="text-muted-foreground text-center">Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Password</Label>
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={role || undefined}
                onValueChange={(value) =>
                  dispatch(setRole(value as "admin" | "buildingManager"))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select your role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="buildingManager">Building Manager</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" disabled={loading} className="w-full h-10 mt-8">
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  )
}