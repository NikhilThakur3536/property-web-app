"use client"

import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import { BadgeDollarSign,LogOut, Building, ChevronDown, Megaphone, User, Wallet, Files, Receipt, ClipboardList, Boxes, SlidersHorizontal } from "lucide-react"
import { HandCoins, FileSignature, Truck, Banknote, Tags, Coins, Building as BuildingIcon, PieChart, BookOpen, Calculator, ListTree, CalendarRange, ShieldCheck, Landmark as LandmarkIcon, BarChart3, Settings2, LayoutDashboard } from "lucide-react"
import Image from "next/image"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter
} from "@/components/ui/sidebar"
import {
  Home,
  Landmark,
  UserCheck,
  Calendar,
  Building2,
  Package,
  Wrench,
  CalendarCheck,
  ShoppingBag,
  Settings,
  Shield,
  FileText,
  AlertCircle,
  MessageSquare,
  Bell,
  User2,
  MoveUp as MoveUpIcon,
  MoveDown as MoveDownIcon,
} from "lucide-react"
import { useRouter } from "next/navigation"


const menuStructure = [
  {
    title: "Overview",
    icon: Home,
    url: "/overview",
  },
  {
    title: "Building Manager",
    icon: User,
    url: "/building-manager",
  },
  {
    title: "Advertisement",
    icon: Megaphone,
    url: "/advertisements",
  },
  {
    title: "Document",
    icon: Files,
    url: "/document",
  },
  {
    title: "Building Mappings",
    icon: Building,
    url: "/building-mappings",
  },
  {
    title: "Residents",
    icon: UserCheck,
    items: [
      { title: "Landlords", icon: Landmark, url: "/landlords" },
      { title: "Tenants", icon: UserCheck, url: "/tenants" },
      { title: "Move In", icon: MoveUpIcon, url: "/movein" },
      { title: "Move Out", icon: MoveDownIcon, url: "/moveout" },
    ],
  },
  {
    title: "Properties",
    icon: Building2,
    items: [
      { title: "Buildings", icon: Building2, url: "/building" },
      { title: "Building Towers", icon: Building2, url: "/building-tower" },
      { title: "Properties", icon: Building2, url: "/properties" },
    ],
  },
  {
    title: "Visits",
    icon: Calendar,
    items: [
      { title: "Visits", icon: Calendar, url: "/visits" },
      { title: "Visit Purposes", icon: Package, url: "/visit-purposes" },
    ],
  },
  {
    title: "Amenities",
    icon: Wrench,
    items: [
      { title: "Amenities", icon: Wrench, url: "/amenities" },
      { title: "Amenity Bookings", icon: CalendarCheck, url: "/amenity-bookings" },
    ],
  },
  {
    title: "Services",
    icon: Wrench,
    items: [
      { title: "Home Services", icon: Wrench, url: "/home-services" },
      { title: "Service Products", icon: ShoppingBag, url: "/service-products" },
      { title: "Service Bookings", icon: Settings, url: "/service-bookings" },
      { title: "Service Providers", icon: Shield, url: "/service-providers" },
    ],
  },
  {
    title: "Rent",
    icon: Receipt,
    items: [
      { title: "Rent Management", icon: Receipt, url: "/rent" },
      { title: "Rent Settings", icon: SlidersHorizontal, url: "/rent/settings" },
    ],
  },
  {
    title: "Inventory",
    icon: ClipboardList,
    items: [
      { title: "Checklists", icon: ClipboardList, url: "/inventory" },
      { title: "Unit Inventory", icon: Boxes, url: "/inventory/units" },
    ],
  },
  {
    title: "Expense",
    icon: HandCoins,
    items: [
      { title: "Supplier Bills", icon: Receipt, url: "/expense" },
      { title: "Contracts", icon: FileSignature, url: "/expense/contracts" },
      { title: "Suppliers", icon: Truck, url: "/expense/vendors" },
      { title: "Supplier Payments", icon: Banknote, url: "/expense/payments" },
      { title: "Categories", icon: Tags, url: "/expense/categories" },
    ],
  },
  {
    title: "Collection",
    icon: Coins,
    items: [
      { title: "Collection Invoices", icon: Receipt, url: "/collection" },
      { title: "Building Charges", icon: BuildingIcon, url: "/collection/charges" },
      { title: "Collection Payments", icon: Banknote, url: "/collection/payments" },
      { title: "Categories", icon: Tags, url: "/collection/categories" },
    ],
  },
  {
    title: "Finance Reports",
    icon: PieChart,
    url: "/finance",
  },
  {
    title: "Accounting",
    icon: Calculator,
    items: [
      { title: "Overview", icon: LayoutDashboard, url: "/accounting" },
      { title: "Journals", icon: BookOpen, url: "/accounting/journals" },
      { title: "Chart of Accounts", icon: ListTree, url: "/accounting/chart" },
      { title: "Periods", icon: CalendarRange, url: "/accounting/periods" },
      { title: "Deposits", icon: ShieldCheck, url: "/accounting/deposits" },
      { title: "Landlord Payouts", icon: LandmarkIcon, url: "/accounting/landlord-payouts" },
      { title: "Reports", icon: BarChart3, url: "/accounting/reports" },
      { title: "Settings", icon: Settings2, url: "/accounting/settings" },
    ],
  },
  {
    title: "Payments",
    icon: Wallet,
    url: "/payments",
  },
  {
    title: "Charges",
    icon: BadgeDollarSign,
    url: "/charges",
  },
  {
    title: "Reports",
    icon: FileText,
    items: [
      { title: "Reports", icon: FileText, url: "/reports" },
      { title: "Report Priorities", icon: AlertCircle, url: "/report-priorities" },
      { title: "Report Categories", icon: FileText, url: "/report-categories" },
    ],
  },
  {
    title: "Community",
    icon: MessageSquare,
    items: [
      { title: "Community Wall", icon: MessageSquare, url: "/community" },
      { title: "Notifications", icon: Bell, url: "/notifications" },
    ],
  },
  {
    title: "Activity",
    icon: User2,
    items: [
      { title: "User Activity", icon: User2, url: "/useractivity" },
    ],
  },
]


const buildingManagerStructure = [
  {
    title: "Overview",
    icon: Home,
    url: "/overview",
  },
  {
    title: "Advertisement",
    icon: Megaphone,
    url: "/advertisements",
  },
  {
    title: "Residents",
    icon: UserCheck,
    items: [
      { title: "Landlords", icon: Landmark, url: "/landlords" },
      { title: "Tenants", icon: UserCheck, url: "/tenants" },
      { title: "Move In", icon: MoveUpIcon, url: "/movein" },
      { title: "Move Out", icon: MoveDownIcon, url: "/moveout" },
    ],
  },
  {
    title: "Properties",
    icon: Building2,
    items: [
      { title: "Building Towers", icon: Building2, url: "/building-tower" },
      { title: "Properties", icon: Building2, url: "/properties" },
    ],
  },
  {
    title: "Visits",
    icon: Calendar,
    items: [
      { title: "Visits", icon: Calendar, url: "/visits" },
      { title: "Visit Purposes", icon: Package, url: "/visit-purposes" },
    ],
  },
  {
    title: "Amenities",
    icon: Wrench,
    items: [
      { title: "Amenities", icon: Wrench, url: "/amenities" },
      { title: "Amenity Bookings", icon: CalendarCheck, url: "/amenity-bookings" },
    ],
  },
  {
    title: "Services",
    icon: Wrench,
    items: [
      { title: "Home Services", icon: Wrench, url: "/home-services" },
      { title: "Service Products", icon: ShoppingBag, url: "/service-products" },
      { title: "Service Bookings", icon: Settings, url: "/service-bookings" },
      { title: "Service Providers", icon: Shield, url: "/service-providers" },
    ],
  },
  {
    title: "Rent",
    icon: Receipt,
    items: [
      { title: "Rent Management", icon: Receipt, url: "/rent" },
      { title: "Rent Settings", icon: SlidersHorizontal, url: "/rent/settings" },
    ],
  },
  {
    title: "Inventory",
    icon: ClipboardList,
    items: [
      { title: "Checklists", icon: ClipboardList, url: "/inventory" },
      { title: "Unit Inventory", icon: Boxes, url: "/inventory/units" },
    ],
  },
  {
    title: "Expense",
    icon: HandCoins,
    items: [
      { title: "Supplier Bills", icon: Receipt, url: "/expense" },
      { title: "Contracts", icon: FileSignature, url: "/expense/contracts" },
      { title: "Suppliers", icon: Truck, url: "/expense/vendors" },
      { title: "Supplier Payments", icon: Banknote, url: "/expense/payments" },
    ],
  },
  {
    title: "Collection",
    icon: Coins,
    items: [
      { title: "Collection Invoices", icon: Receipt, url: "/collection" },
      { title: "Building Charges", icon: BuildingIcon, url: "/collection/charges" },
      { title: "Collection Payments", icon: Banknote, url: "/collection/payments" },
    ],
  },
  {
    title: "Finance Reports",
    icon: PieChart,
    url: "/finance",
  },
  {
    title: "Accounting",
    icon: Calculator,
    items: [
      { title: "Reports", icon: BarChart3, url: "/accounting/reports" },
    ],
  },
  {
    title: "Payments",
    icon: Wallet,
    url: "/payments",
  },
  {
    title: "Reports",
    icon: FileText,
    items: [
      { title: "Reports", icon: FileText, url: "/reports" },
      { title: "Report Priorities", icon: AlertCircle, url: "/report-priorities" },
      { title: "Report Categories", icon: FileText, url: "/report-categories" },
    ],
  },
  {
    title: "Community",
    icon: MessageSquare,
    items: [
      { title: "Community Wall", icon: MessageSquare, url: "/community" },
      { title: "Notifications", icon: Bell, url: "/notifications" },
    ],
  },
  {
    title: "Activity",
    icon: User2,
    items: [
      { title: "User Activity", icon: User2, url: "/useractivity" },
    ],
  },
]

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()

  // const handleLogout = () => {
  //   localStorage.clear()

  //   sessionStorage.clear()

  //   router.push("/")
    
  // }

  const getUserRole = () => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("userRole") || "admin"
    }
    return "admin"
  }

  const [userRole, setUserRole] = useState<string>("admin")

  useEffect(() => {
    setUserRole(getUserRole())

    const handleStorageChange = () => {
      setUserRole(getUserRole())
    }

    window.addEventListener("storage", handleStorageChange)
    return () => window.removeEventListener("storage", handleStorageChange)
  }, [])

  const activeMenu = userRole === "buildingManager" ? buildingManagerStructure : menuStructure

  const getInitialOpenMenus = () => {
    const open: Record<string, boolean> = {}
    activeMenu.forEach((item) => {
      if (item.items) {
        const hasActiveSubItem = item.items.some((sub) => sub.url === pathname)
        if (hasActiveSubItem) {
          open[item.title] = true
        }
      }
    })
    return open
  }

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(getInitialOpenMenus)

  useEffect(() => {
    setOpenMenus(getInitialOpenMenus())
  }, [pathname, userRole])

  const toggleMenu = (title: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [title]: !prev[title],
    }))
  }

  const isActive = (url: string | undefined) => pathname === url
  const isParentActive = (items?: any[]) => items?.some((item) => isActive(item.url))

  return (
    <Sidebar collapsible="icon" className="w-[250px] bg-white border-r">
      <SidebarHeader className="p-3 border-b bg-gray-50">
        <div className="flex items-center gap-3 w-full group-data-[state=collapsed]:justify-center">
          <div className="w-10 h-10 rounded-full bg-black p-2 border-2 border-white flex items-center justify-center overflow-hidden shrink-0 group-data-[state=collapsed]:hidden">
            <Image src="/almaha.png" width={40} height={40} alt="logo" />
          </div>
          <div className="flex flex-col gap-[0.1rem] items-start justify-center transform -translate-y-1 group-data-[state=collapsed]:hidden">
            <span className="text-lg font-semibold">Al Maha</span>
            <span className="text-[.6rem] text-muted-foreground">Domain Dashboard</span>
          </div>
          <div className="ml-auto">
            <SidebarTrigger />
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {activeMenu.map((item) => {
                const hasSubmenu = Array.isArray(item.items)
                const parentActive = isParentActive(item.items)
                const itemActive = isActive(item.url)

                return (
                  <SidebarMenuItem key={item.title}>
                    {hasSubmenu ? (
                      <>
                        <SidebarMenuButton
                          asChild={false}
                          onClick={() => toggleMenu(item.title)}
                          className={`
                            hover:bg-emerald-100 hover:text-emerald-700 cursor-pointer
                            ${parentActive ? "bg-emerald-50 text-emerald-700 font-medium" : ""}
                          `}
                        >
                          <div className="flex w-full items-center justify-between">
                            <div className="flex items-center gap-2">
                              <item.icon className="h-4 w-4" />
                              <span>{item.title}</span>
                            </div>
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-200 ${
                                openMenus[item.title] ? "rotate-180" : ""
                              }`}
                            />
                          </div>
                        </SidebarMenuButton>

                        {/* Submenu Items */}
                        <SidebarMenuSub
                          className={`
                            overflow-hidden transition-all duration-300 ease-in-out
                            ${openMenus[item.title] ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}
                          `}
                        >
                          {item.items?.map((subItem) => {
                            const subActive = isActive(subItem.url)
                            return (
                              <SidebarMenuSubItem key={subItem.title}>
                                <SidebarMenuSubButton asChild>
                                  <a
                                    href={subItem.url}
                                    className={`
                                      hover:bg-emerald-100 hover:text-emerald-700 rounded-md transition-colors
                                      ${subActive
                                        ? "bg-emerald-100 text-emerald-700 font-medium"
                                        : "text-sidebar-foreground"}
                                    `}
                                  >
                                    <subItem.icon className="mr-2 h-4 w-4" color="black" />
                                    <span>{subItem.title}</span>
                                  </a>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            )
                          })}
                        </SidebarMenuSub>
                      </>
                    ) : (
                      /* Single Menu Item */
                      <SidebarMenuButton asChild>
                        <a
                          href={item.url}
                          className={`
                            hover:bg-emerald-100 hover:text-emerald-700 transition-colors
                            ${itemActive ? "bg-emerald-100 text-emerald-700 font-medium" : ""}
                          `}
                        >
                          <item.icon className="mr-2 h-4 w-4" />
                          <span>{item.title}</span>
                        </a>
                      </SidebarMenuButton>
                    )}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t bg-gray-50/80">
  <SidebarMenu>
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        className="w-full justify-start hover:bg-red-100 hover:text-red-700 text-red-600 font-medium transition-colors group"
      >
        <button
          onClick={() => {
            // Clear storage
            localStorage.clear();
            sessionStorage.clear();
            // Navigate to home page
            router.push("/");
          }}
          className="flex items-center w-full"
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Logout</span>
        </button>
      </SidebarMenuButton>
    </SidebarMenuItem>
  </SidebarMenu>
</SidebarFooter>

    </Sidebar>
  )
}