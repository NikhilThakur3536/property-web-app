"use client"

import { useState } from "react"
import { ChevronDown, User } from "lucide-react"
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
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({})

  const toggleMenu = (title: string) => {
    setOpenMenus(prev => ({
      ...prev,
      [title]: !prev[title],
    }))
  }

  return (
    <Sidebar collapsible="icon" className=" w-[250px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-white">
      <SidebarHeader className="w-full p-3 bg-grey-300 border-b ">
        <div className="
          flex items-center gap-3 w-full 
          group-data-[state=collapsed]:justify-center
          group-data-[state=collapsed]:flex-col
        ">

          {/* Logo ALWAYS visible */}
          <div className="w-10 h-10 rounded-full bg-black p-2 border-2 border-white 
              flex items-center justify-center overflow-hidden shrink-0 group-data-[state=collapsed]:hidden">
            <Image src="/almaha.png" width={40} height={40} alt="logo" />
          </div>

          {/* Text HIDDEN when collapsed */}
          <div className="
              flex flex-col gap-[0.1rem] items-start justify-center transform -translate-y-1
              group-data-[state=collapsed]:hidden
            ">
            <span className="text-lg font-semibold">Al Maha</span>
            <span className="text-[.6rem]">Domain DashBoard</span>
          </div>

          {/* Trigger moves to center when collapsed */}
          <div className="ml-auto group-data-[state=collapsed]:ml-0">
            <SidebarTrigger />
          </div>

        </div>
      </SidebarHeader>
      <SidebarContent className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-white">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuStructure.map((item) => {
                const hasSubmenu = Array.isArray(item.items)

                return (
                  <SidebarMenuItem key={item.title}>
                    {hasSubmenu ? (
                      <>
                        {/* Parent Button */}
                        <SidebarMenuButton asChild={false} className="hover:bg-[#1DB286]">
                          <div
                            onClick={() => toggleMenu(item.title)}
                            className="flex w-full items-center justify-between cursor-pointer "
                          >
                            <div className="flex items-center">
                              <item.icon className="mr-2 h-4 w-4" />
                              <span className="">{item.title}</span>
                            </div>

                            {/* Chevron */}
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-200 ${
                                openMenus[item.title] ? "rotate-180" : ""
                              }`}
                            />
                          </div>
                        </SidebarMenuButton>

                        {/* Submenu */}
                        <SidebarMenuSub
                          className={`overflow-hidden transition-all duration-300 ${
                            openMenus[item.title]
                              ? "max-h-96 opacity-100"
                              : "max-h-0 opacity-0"
                          }`}
                        >
                          {item.items?.map((subItem) => (
                            <SidebarMenuSubItem key={subItem.title} className="text-sidebar-foreground">
                              <SidebarMenuSubButton asChild >
                                <a href={subItem.url} className="hover:text-white hover:stroke-white">
                                  <subItem.icon className="mr-2 h-4 w-4 stroke-sidebar-foreground "/>
                                  <span>{subItem.title}</span>
                                </a>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </>
                    ) : (
                      // Normal Single Item
                      <SidebarMenuButton asChild>
                        <a href={item.url}>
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