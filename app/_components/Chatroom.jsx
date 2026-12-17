"use client"
import React, { useState, useEffect, useRef } from 'react';
import { collection, addDoc, query, where, onSnapshot, orderBy,serverTimestamp,doc,updateDoc } from 'firebase/firestore';
import { db } from '@/config/firebaseConfig';
import MessageCard from './MessageCard';
import { validPrivateFile } from '@/app/_utils/private-files';
import MessageInput from './MessageInput';
import { ArrowLeft } from 'lucide-react';

function Chatroom({ user ,selectedChatroom,onBack}) {
  
  const me = user
  const other = selectedChatroom?.otherData
  const chatRoomId = selectedChatroom?.id
 
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const messagesContainerRef = useRef(null);
  const [image, setImage] = useState(null);

  useEffect(() => {

    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages]);


useEffect(() => {
  if(!chatRoomId) return;
  const unsubscribe = onSnapshot(
    query(collection(db, 'messages'),where("chatRoomId","==",chatRoomId),orderBy('time', 'asc')),
    (snapshot) => {
      const messages = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      // console.log(messages);
      setMessages(messages);
    }
  );

  return unsubscribe;
}, [chatRoomId]);


 const sendMessage = async () => {
    const messagesCollection = collection(db, 'messages');
    if (!chatRoomId || !me?.uid || (!message.trim() && !image)) return;
    if (image && !validPrivateFile(image, 'chat-files', chatRoomId, me.uid)) return;

  try {
    const newMessage = {
      chatRoomId:chatRoomId,
      sender: me.uid,
      content: message.trim(),
      time: serverTimestamp(),
      image: image,
    };

    await addDoc(messagesCollection, newMessage);
    setMessage('');
    setImage('');
    const chatroomRef = doc(db, 'chatrooms', chatRoomId);
    await updateDoc(chatroomRef, { lastMessage: message.trim() || "Image",timestamp:serverTimestamp() });


    
  } catch (error) {
    console.error('Error sending message:', error.message);
  }

  if (messagesContainerRef.current) {
    messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
  }
    
}


  return (
    <div className='flex flex-col h-screen'>
    <ArrowLeft className='text-primary cursor-pointer hidden max-sm:block' onClick={onBack}/>
      <div ref={messagesContainerRef} className='flex-1 overflow-y-auto p-10 max-sm:p-2'>
        {messages?.map((message) => (
          <MessageCard key={message.id} message={message} me={me} other={other}/>
        ))}
      </div>


      <MessageInput sendMessage={sendMessage} message={message} setMessage={setMessage} image={image} setImage={setImage} selectedChatroom={selectedChatroom}/>
    </div>
  );
}


export default Chatroom
