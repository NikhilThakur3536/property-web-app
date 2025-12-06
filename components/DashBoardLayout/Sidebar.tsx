"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { Building, ChevronDown, Megaphone, User, Wallet } from "lucide-react"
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
  SidebarHeader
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

const menuStructure = [
  {
    title: "Overview",
    icon: Home,
    url: "/admin/overview",
  },
  {
    title: "Building Manager",
    icon: User,
    url: "/admin/building-manager",
  },
  {
    title: "Advertisement",
    icon: Megaphone,
    url: "/admin/advertisements",
  },
  {
    title: "Building Mappings",
    icon: Building,
    url: "/admin/building-mappings",
  },
  {
    title: "Residents",
    icon: UserCheck,
    items: [
      { title: "Landlords", icon: Landmark, url: "/admin/landlords" },
      { title: "Tenants", icon: UserCheck, url: "/admin/tenants" },
      { title: "Move In", icon: MoveUpIcon, url: "/admin/movein" },
      { title: "Move Out", icon: MoveDownIcon, url: "/admin/moveout" },
    ],
  },
  {
    title: "Properties",
    icon: Building2,
    items: [
      { title: "Buildings", icon: Building2, url: "/admin/building" },
      { title: "Building Towers", icon: Building2, url: "/admin/building-tower" },
      { title: "Properties", icon: Building2, url: "/admin/properties" },
    ],
  },
  {
    title: "Visits",
    icon: Calendar,
    items: [
      { title: "Visits", icon: Calendar, url: "/admin/visits" },
      { title: "Visit Purposes", icon: Package, url: "/admin/visit-purposes" },
    ],
  },
  {
    title: "Amenities",
    icon: Wrench,
    items: [
      { title: "Amenities", icon: Wrench, url: "/admin/amenities" },
      { title: "Amenity Bookings", icon: CalendarCheck, url: "/admin/amenity-bookings" },
    ],
  },
  {
    title: "Services",
    icon: Wrench,
    items: [
      { title: "Home Services", icon: Wrench, url: "/admin/home-services" },
      { title: "Service Products", icon: ShoppingBag, url: "/admin/service-products" },
      { title: "Service Bookings", icon: Settings, url: "/admin/service-bookings" },
      { title: "Service Providers", icon: Shield, url: "/admin/service-providers" },
    ],
  },
   {
    title: "Payments",
    icon: Wallet,
    url: "/admin/payments",
  },
  {
    title: "Reports",
    icon: FileText,
    items: [
      { title: "Reports", icon: FileText, url: "/admin/reports" },
      { title: "Report Priorities", icon: AlertCircle, url: "/admin/report-priorities" },
      { title: "Report Categories", icon: FileText, url: "/admin/report-categories" },
    ],
  },
  {
    title: "Community",
    icon: MessageSquare,
    items: [
      { title: "Community Wall", icon: MessageSquare, url: "/admin/community" },
      { title: "Notifications", icon: Bell, url: "/admin/notifications" },
    ],
  },
  {
    title: "Activity",
    icon: User2,
    items: [
      { title: "User Activity", icon: User2, url: "/admin/useractivity" },
    ],
  },
]

export function AppSidebar() {
  const pathname = usePathname()

  // Auto-open parent menu if any of its sub-items is active
  const getInitialOpenMenus = () => {
    const open: Record<string, boolean> = {}
    menuStructure.forEach((item) => {
      if (item.items) {
        const hasActiveSubItem = item.items.some(sub => sub.url === pathname)
        if (hasActiveSubItem) {
          open[item.title] = true
        }
      }
    })
    return open
  }

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(getInitialOpenMenus)

  const toggleMenu = (title: string) => {
    setOpenMenus(prev => ({
      ...prev,
      [title]: !prev[title],
    }))
  }

  const isActive = (url: string | undefined) => pathname === url
  const isParentActive = (items?: any[]) => items?.some(item => isActive(item.url))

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

      <SidebarContent className="bg-white">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuStructure.map((item) => {
                const hasSubmenu = Array.isArray(item.items)
                const parentActive = isParentActive(item.items)
                const itemActive = isActive(item.url)

                return (
                  <SidebarMenuItem key={item.title}>
                    {hasSubmenu ? (
                      <>
                        {/* Parent Menu Button */}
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

                        {/* Submenu */}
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
                                        : "text-sidebar-foreground"
                                      }
                                    `}
                                  >
                                    <subItem.icon className="mr-2 h-4 w-4 " color="black" />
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
    </Sidebar>
  )
}