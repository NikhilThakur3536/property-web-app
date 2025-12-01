'use client'

import { usePathname } from "next/navigation"

export default function Topbar () {

    const pathname = usePathname()

    const title = pathname
    .replace("/dashboard/", "")
    .replace("/", "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase()) || "Dashboard"

    return(
        <div className="w-full  px-4 ">
            <div className="w-full border-b-2 border-grey flex items-center h-16">{title}</div> 
        </div>
    )
}