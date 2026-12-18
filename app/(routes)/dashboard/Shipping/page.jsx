"use client"
import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Shippingform from "./_components/Shippingform";
import ShippingHistory from "./_components/ShippingHistory";
import { Button } from "@/components/ui/button";
import { auth } from "@/config/firebaseConfig";
import { useAuthState } from "react-firebase-hooks/auth";
import { toast } from "sonner";
import Forwarderslist from "./_components/Forwarderslist";
import globalapi from "@/app/_utils/globalapi";

const Shipping = ({ initialTab, enquiryId }) => {
    const [loading, setLoading] = useState(false);
    const [tab, setTab] = useState(initialTab);
    const [submitted, setSubmitted] = useState(null);
    const [user] = useAuthState(auth);
    const addEnquiry = async (formData) => {
      if (loading || !user) return;
      setLoading(true);
      try {
        await globalapi.addData(formData, user);
        toast("Inquiery submitted successfully!");
        setSubmitted(formData);
      } catch {
        toast("something went wrong!");
      } finally {
        setLoading(false);
      }
    };
    const toggle = () => {
      setTab("form");
      setSubmitted(null);
    };
    const secondtoggle = () => setTab("history");
    const isOpen = tab === "form";
    const secondOpen = tab === "history";
    const content = secondOpen ? <ShippingHistory initialEnquiryId={enquiryId} /> : submitted ? (
      <Forwarderslist selectedCountry={submitted.destination} inquiery={submitted} transportation={submitted.transportation}/>
    ) : <Shippingform onAdd={addEnquiry} loading={loading}/>;
    return (
        <div className="p-10">
            <div className="flex flex-row">
                <Button className={`${isOpen && "bg-secondary border-b-2"}`} variant="ghost" onClick={toggle}>Inquiery Form</Button>
                <Button className={`${secondOpen && "bg-secondary border-b-2"}`} variant="ghost" onClick={secondtoggle}>Submitted Inquiery</Button>
            </div>
            <div className="border-lg border-gray-400 shadow-lg pb-8">
                {content}
            </div>
        </div>
    );
};

function ShippingEntry() {
    const params = useSearchParams();
    const tab = params.get("view") === "history" ? "history" : "form";
    const id = params.get("enquiryId");
    const enquiryId = tab === "history" && /^[A-Za-z0-9_-]{1,128}$/.test(id || "") ? id : null;
    return <Shipping key={tab + ":" + (enquiryId || "")} initialTab={tab} enquiryId={enquiryId} />;
}

export default function ShippingPage() {
    return <Suspense fallback={<p role="status" className="p-6">Loading enquiries…</p>}>
        <ShippingEntry />
    </Suspense>;
}
