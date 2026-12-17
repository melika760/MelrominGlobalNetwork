"use client"
import { Button } from '@/components/ui/button';
import React, { useState } from 'react'

const Collapsible = ({title,children}) => {
    const[Isopen,setIsOpen]=useState(false)
    const toggle=()=>{
        setIsOpen(!Isopen)
    }
  return (
<div className="w-[200px] p-10">
            <Button 
                className="w-[300px] py-2 px-4  focus:outline-none focus:ring focus:ring-blue-300 transition duration-200" variant={"ghost"}
                aria-expanded={Isopen}
                onClick={toggle}
            >
                {title}
            </Button>
            <div
                inert={!Isopen}
                className="grid overflow-hidden transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none"
                style={{ gridTemplateRows: Isopen ? "1fr" : "0fr" }}
            >
                <div className="min-h-0 overflow-hidden"><div className="py-2 px-4">{children}</div></div>
            </div>
        </div>
  )
}

export default Collapsible
