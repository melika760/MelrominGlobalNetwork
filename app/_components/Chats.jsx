"use client";
import React, { useState, useEffect } from "react";
import { useAuthState } from "react-firebase-hooks/auth";
import { auth, db } from "@/config/firebaseConfig";
import { doc, getDocFromServer } from "firebase/firestore";
import Users from "@/app/_components/Users";
import Chatroom from "@/app/_components/Chatroom";
import { useSearchParams } from "next/navigation";


const Chats = () => {
    const [user] = useAuthState(auth);
    const [selectedChatroom, setSelectedChatroom] = useState(null);
    const [isMobile, setIsMobile] = useState(false);
   const searchparam=useSearchParams()
   const chatroomId=searchparam.get("chatroomId")
  
    
    useEffect(() => {
      const handleResize = () => {
        setIsMobile(window.innerWidth <= 768); 
      };
      // Run on component mount
      handleResize();
      // Add event listener for window resize
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }, []);
  
    const uid = user?.uid;
    useEffect(() => {
      if (!chatroomId || !uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(chatroomId)) return;
      let active = true;
      getDocFromServer(doc(db, "chatrooms", chatroomId)).then(snapshot => {
        if (!active || !snapshot.exists()) return;
        const data = snapshot.data();
        if (Array.isArray(data.users) && data.users.includes(uid)) {
          setSelectedChatroom({ id: snapshot.id, otherData: data.usersData });
        }
      }).catch(() => {});
      return () => { active = false; };
    }, [chatroomId, uid]);
    const onBack=()=>{
      setSelectedChatroom(null)
    }
  
    return (
      <div className="flex h-screen max-sm:w-full">
        {/* If on mobile and no chatroom is selected, show users list */}
        {isMobile && !selectedChatroom && (
          <div className="w-full">
            <Users userData={user} setSelectedChatroom={setSelectedChatroom} />
          </div>
        )}
  
        {/* If on mobile and a chatroom is selected, show chatroom */}
        {isMobile && selectedChatroom && (
          <div className="w-full">
            <Chatroom key={selectedChatroom?.id ?? "no-room"} user={user} selectedChatroom={selectedChatroom} onBack={onBack}/>
          </div>
        )}
  
        {/* If not on mobile, show both users and chatroom */}
        {!isMobile && (
          <>
            <div className="flex-shrink-0 w-3/12">
              <Users userData={user} setSelectedChatroom={setSelectedChatroom} />
            </div>
            <div className="flex-grow w-9/12">
              <Chatroom key={selectedChatroom?.id ?? "no-room"} user={user} selectedChatroom={selectedChatroom} onBack={onBack}/>
            </div>
          </>
        )}
      </div>
    );
}

export default Chats
