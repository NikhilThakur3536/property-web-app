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
import { toast, Toaster } from "sonner"

export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [formError, setFormError] = useState("")
  const [roleError, setRoleError] = useState("")

  const router = useRouter()  
  const dispatch = useDispatch<AppDispatch>()
  
  const role = useSelector((state: RootState) => state.role.role)
  const { loading, success } = useSelector((state: RootState) => state.auth)

  // A signed-in user opening the login page goes straight to the dashboard.
  useEffect(() => {
    const token = localStorage.getItem("authToken") || localStorage.getItem("domainToken")
    if (token && token !== "null") router.replace("/overview")
  }, [router])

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

    setFormError("")

    if (!role) {
      setRoleError("Please select a role")
      return
    }
    setRoleError("")

    const result = await dispatch(loginUser({ email, password }))
    if (loginUser.rejected.match(result)) {
      const payload: any = result.payload
      const message =
        (typeof payload === "string" ? payload : payload?.message) ||
        "Invalid email or password"
      setFormError(message)
      setPassword("")
    }
  }

  useEffect(() => {
    if (success) {
      toast.success("Login successful!")
      router.push("/overview")
    }
  }, [success, router])


  return (
    <main className="relative h-screen w-full flex items-center justify-center overflow-hidden">
      <Toaster richColors position="bottom-right" />
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0"
        style={{ backgroundImage: "url('/bg.jpg')" }}
      />

      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-10"></div>

      <div className="relative z-20 w-full flex justify-center">
        <Card className="w-full max-w-md p-6 shadow-2xl border-0 bg-white/90 backdrop-blur-md">
          <div className="mb-4">
            <h1 className="text-3xl font-bold text-foreground mb-2 text-center">Welcome</h1>
            <p className="text-muted-foreground text-center">Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {formError && (
              <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                name="email"
                autoComplete="username"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                name="password"
                autoComplete="current-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-role">Role</Label>
              <Select
                value={role || undefined}
                onValueChange={(value) => {
                  setRoleError("")
                  dispatch(setRole(value as "admin" | "buildingManager"))
                }}
              >
                <SelectTrigger id="login-role" aria-label="Role" aria-invalid={!!roleError}>
                  <SelectValue placeholder="Select your role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="buildingManager">Building Manager</SelectItem>
                </SelectContent>
              </Select>
              {roleError && (
                <p role="alert" className="text-sm text-red-600">{roleError}</p>
              )}
            </div>

            <Button type="submit" disabled={loading} className="w-full h-10 mt-4">
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  )
}