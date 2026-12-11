"use client"

import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import { usePermissions } from "@/components/finance/permissions"
import { BadgeDollarSign,LogOut, Building, ChevronDown, Megaphone, User, Wallet, Files, Receipt, ClipboardList, Boxes, SlidersHorizontal } from "lucide-react"
import { KeyRound, HandCoins, FileSignature, Truck, Banknote, Tags, Coins, Building as BuildingIcon, PieChart, BookOpen, Calculator, ListTree, CalendarRange, ShieldCheck, Landmark as LandmarkIcon, BarChart3, Settings2, LayoutDashboard, Scale, Grid3x3 } from "lucide-react"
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


const ACCOUNTING_ITEMS = [
  { title: "Overview", icon: LayoutDashboard, url: "/accounting", module: "JOURNAL" },
  { title: "Journals", icon: BookOpen, url: "/accounting/journals", module: "JOURNAL" },
  { title: "Chart of Accounts", icon: ListTree, url: "/accounting/chart", module: "CHART_OF_ACCOUNTS" },
  { title: "Periods", icon: CalendarRange, url: "/accounting/periods", module: "FISCAL_YEAR" },
  { title: "Deposits", icon: ShieldCheck, url: "/accounting/deposits", module: "JOURNAL" },
  { title: "Landlord Payouts", icon: LandmarkIcon, url: "/accounting/landlord-payouts", module: "JOURNAL" },
  { title: "Opening Balances", icon: Scale, url: "/accounting/opening", module: "JOURNAL" },
  { title: "Reports", icon: BarChart3, url: "/accounting/reports", module: "ACCOUNTING_REPORT" },
  { title: "Settings", icon: Settings2, url: "/accounting/settings", module: "ACCOUNTING_SETTINGS" },
]

const ACCESS_GROUP = {
  title: "Access",
  icon: ShieldCheck,
  items: [{ title: "Roles & Permissions", icon: KeyRound, url: "/roles", module: "ROLE" }],
}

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
      { title: "Overview", icon: LayoutDashboard, url: "/rent", module: "RENT_INVOICE" },
      { title: "Agreements", icon: FileSignature, url: "/rent/agreements", module: "RENT_INVOICE" },
      { title: "Invoices", icon: Receipt, url: "/rent/invoices", module: "RENT_INVOICE" },
      { title: "Payments", icon: Wallet, url: "/rent/payments", module: "RENT_INVOICE" },
      { title: "Rent Settings", icon: SlidersHorizontal, url: "/rent/settings", module: "RENT_SETTINGS" },
    ],
  },
  {
    title: "Inventory",
    icon: ClipboardList,
    items: [
      { title: "Checklists", icon: ClipboardList, url: "/inventory", module: "INVENTORY" },
      { title: "Unit Inventory", icon: Boxes, url: "/inventory/units", module: "INVENTORY" },
    ],
  },
  {
    title: "Expense",
    icon: HandCoins,
    items: [
      { title: "Supplier Bills", icon: Receipt, url: "/expense", module: "EXPENSE_BILL" },
      { title: "Contracts", icon: FileSignature, url: "/expense/contracts", module: "EXPENSE_CONTRACT" },
      { title: "Suppliers", icon: Truck, url: "/expense/vendors", module: "EXPENSE_VENDOR" },
      { title: "Supplier Payments", icon: Banknote, url: "/expense/payments", module: "EXPENSE_PAYMENT" },
      { title: "Unit Costs", icon: Grid3x3, url: "/expense/unit-costs", module: "EXPENSE_BILL" },
      { title: "Categories", icon: Tags, url: "/expense/categories", module: "EXPENSE_CATEGORY" },
    ],
  },
  {
    title: "Collection",
    icon: Coins,
    items: [
      { title: "Collection Invoices", icon: Receipt, url: "/collection", module: "COLLECTION_INVOICE" },
      { title: "Building Charges", icon: BuildingIcon, url: "/collection/charges", module: "COLLECTION_CHARGE" },
      { title: "Collection Payments", icon: Banknote, url: "/collection/payments", module: "COLLECTION_PAYMENT" },
    ],
  },
  {
    title: "Finance Reports",
    icon: PieChart,
    url: "/finance",
    module: ["FINANCE_REPORT", "EXPENSE_BILL"],
  },
  {
    title: "Accounting",
    icon: Calculator,
    items: [
      ...ACCOUNTING_ITEMS,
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
  ACCESS_GROUP,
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
      { title: "Overview", icon: LayoutDashboard, url: "/rent", module: "RENT_INVOICE" },
      { title: "Agreements", icon: FileSignature, url: "/rent/agreements", module: "RENT_INVOICE" },
      { title: "Invoices", icon: Receipt, url: "/rent/invoices", module: "RENT_INVOICE" },
      { title: "Payments", icon: Wallet, url: "/rent/payments", module: "RENT_INVOICE" },
      { title: "Rent Settings", icon: SlidersHorizontal, url: "/rent/settings", module: "RENT_SETTINGS" },
    ],
  },
  {
    title: "Inventory",
    icon: ClipboardList,
    items: [
      { title: "Checklists", icon: ClipboardList, url: "/inventory", module: "INVENTORY" },
      { title: "Unit Inventory", icon: Boxes, url: "/inventory/units", module: "INVENTORY" },
    ],
  },
  {
    title: "Expense",
    icon: HandCoins,
    items: [
      { title: "Supplier Bills", icon: Receipt, url: "/expense", module: "EXPENSE_BILL" },
      { title: "Contracts", icon: FileSignature, url: "/expense/contracts", module: "EXPENSE_CONTRACT" },
      { title: "Suppliers", icon: Truck, url: "/expense/vendors", module: "EXPENSE_VENDOR" },
      { title: "Supplier Payments", icon: Banknote, url: "/expense/payments", module: "EXPENSE_PAYMENT" },
      { title: "Unit Costs", icon: Grid3x3, url: "/expense/unit-costs", module: "EXPENSE_BILL" },
      { title: "Categories", icon: Tags, url: "/expense/categories", module: "EXPENSE_CATEGORY" },
    ],
  },
  {
    title: "Collection",
    icon: Coins,
    items: [
      { title: "Collection Invoices", icon: Receipt, url: "/collection", module: "COLLECTION_INVOICE" },
      { title: "Building Charges", icon: BuildingIcon, url: "/collection/charges", module: "COLLECTION_CHARGE" },
      { title: "Collection Payments", icon: Banknote, url: "/collection/payments", module: "COLLECTION_PAYMENT" },
    ],
  },
  {
    title: "Finance Reports",
    icon: PieChart,
    url: "/finance",
    module: ["FINANCE_REPORT", "EXPENSE_BILL"],
  },
  {
    title: "Accounting",
    icon: Calculator,
    items: [
      ...ACCOUNTING_ITEMS,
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
  ACCESS_GROUP,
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

  const { can } = usePermissions()
  const baseMenu: any[] = userRole === "buildingManager" ? buildingManagerStructure : menuStructure
  // Hide finance / access entries the signed-in staff role cannot read (the domain owner sees everything).
  const activeMenu = baseMenu
    .filter((item) => !item.module || [].concat(item.module).some((m: string) => can(m)))
    .map((item) => (item.items ? { ...item, items: item.items.filter((sub: any) => !sub.module || can(sub.module)) } : item))
    .filter((item) => !item.items || item.items.length > 0)

  const getInitialOpenMenus = () => {
    const open: Record<string, boolean> = {}
    activeMenu.forEach((item) => {
      if (item.items) {
        const hasActiveSubItem = item.items.some((sub: any) => sub.url === pathname)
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

  // exact match, or a detail page under a two-level section (e.g. /rent/invoices/123 keeps Invoices lit)
  const isActive = (url: string | undefined) => !!url && (pathname === url || (url.split('/').length > 2 && pathname.startsWith(`${url}/`)))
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
                          {item.items?.map((subItem: any) => {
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
            // Navigate to login; replace so Back cannot return to a protected page
            router.replace("/");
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