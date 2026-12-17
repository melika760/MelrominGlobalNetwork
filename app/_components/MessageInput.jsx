import { Input } from '@/components/ui/input'
import { Image, Paperclip, ScrollText, Send, Smile } from 'lucide-react'
import { db, auth } from '@/config/firebaseConfig'
import { uploadPrivateImage } from '@/app/_utils/private-files'
import React, { useEffect, useState, useRef } from 'react'
import { Label } from '@/components/ui/label'
import EmojiPicker from 'emoji-picker-react';
import { collection, getDocs, query, where, doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { useAuthState } from 'react-firebase-hooks/auth'
import { toast } from 'sonner'

const MessageInput = ({ sendMessage, message, setMessage,image,setImage,selectedChatroom}) => {
  const [date, setDate] = useState('');
  const [file, setFile] = useState(null);
  const [file2, setFile2] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadProgres, setUploadProgres] = useState(0);
  const [imagePreview, setImagePreview] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [existingContractRoom, setExistingContractRoom] = useState(null);
  const [enteredAmount, setenteredamount] = useState('');
  const [user] = useAuthState(auth);
  const room = selectedChatroom?.id;
  const uid = user?.uid;
  const disable = Boolean(room && room === existingContractRoom);
  const busy = useRef(false);

  useEffect(() => {
    if (!room || !uid) return;
    let active = true;
    getDocs(query(collection(db, 'contracts'), where('users', 'array-contains', uid)))
      .then(result => {
        if (active) setExistingContractRoom(result.docs.some(item => item.data().chatRoomId === room) ? room : null);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [room, uid]);

  function selectFile(event, select) {
    const chosen = event.target.files?.[0] ?? null;
    select(chosen);
    setImagePreview(null);
    if (!chosen) return;
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(chosen);
  }

  const handleFileChange = event => selectFile(event, setFile);
  const handleFileChanges = event => selectFile(event, setFile2);

  async function handleuploads() {
    if (busy.current || disable) return;
    const amount = Number(enteredAmount);
    const members = selectedChatroom?.otherData;
    if (!room || !uid || !members?.Supplier || !members?.userfwd || !members?.Commodity) {
      toast('Open a verified shipment conversation first.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e9 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      toast('Enter a valid amount and delivery date.');
      return;
    }
    busy.current = true;
    try {
      const contractPath = await uploadPrivateImage({
        file: file2, scope: 'contract-files', room, uid, progress: setUploadProgres,
      });
      await setDoc(doc(db, 'contracts', room), {
        finalAmount: amount, agreedDate: date, contractPath, chatRoomId: room,
        createdAt: serverTimestamp(), Commodity: members.Commodity,
        users: [members.Supplier, members.userfwd], Status: 'Active', userId: uid,
      });
      setFile2(null);
      setImagePreview(null);
      setExistingContractRoom(room);
      document.getElementById('my_modal_4')?.close();
      toast('Your contract was submitted.');
    } catch {
      toast('Could not submit the contract. Check the image size and your shipment access.');
    } finally {
      setUploadProgres(0);
      busy.current = false;
    }
  }

  async function handleUpload() {
    if (busy.current) return;
    busy.current = true;
    try {
      const path = await uploadPrivateImage({
        file, scope: 'chat-files', room, uid, progress: setUploadProgress,
      });
      setFile(null);
      setImage(path);
      setImagePreview(null);
      document.getElementById('my_modal_3')?.close();
    } catch {
      toast('Could not upload the image. Check its type, size and your shipment access.');
    } finally {
      setUploadProgress(0);
      busy.current = false;
    }
  }

  const handleEmojiClick = emojiData => setMessage(previous => previous + emojiData.emoji);
  return (
    <div className='flex items-center p-4 border-t border-gray-200 relative bg-fixed'>
   
 {image ? <Image aria-label="Image attached" className='text-green-600 mr-2 text-xs'/> :
    <button type="button" disabled={!room || !uid} aria-label="Attach image" onClick={() => document.getElementById('my_modal_3')?.showModal()}>
      <Paperclip className='text-gray-500 cursor-pointer mr-2 text-xs' aria-hidden="true"/>
    </button>}
<button type="button" disabled={!room || !uid} aria-label={disable ? "Contract already submitted" : "Create contract"}
  onClick={() => disable ? toast("You've already made this contract!") : document.getElementById('my_modal_4')?.showModal()}>
  <ScrollText className={(disable?'text-green-500':'text-gray-500')+' cursor-pointer mr-2 text-xs'} aria-hidden="true"/>
</button>
<button onClick={() => setShowEmojiPicker(!showEmojiPicker)}>
        <Smile className='text-gray-500 cursor-pointer mr-2 text-xs'/>
      </button>
  <Input type="text" className="flex-1 border-none p-2 outline-none" placeholder="Type a message..." value={message}
        onChange={(e) => setMessage(e.target.value)}/>
  <button type='button' aria-label='Send message' onClick={sendMessage}><Send className='text-gray-500 cursor-pointer ml-2' aria-hidden='true'/></button>
  {showEmojiPicker && (
        <div className='absolute right-0 bottom-full p-2'>
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            disableAutoFocus={true}
          />
        </div>
      )}
      <dialog id='my_modal_4' className='modal'>
      <div className="modal-box relative p-6 bg-white rounded-lg shadow-lg max-w-lg w-full">
        <h2>Ready for making contract?</h2>
        <form method="dialog" className="space-y-4">
        <Label htmlFor="TotalAmount">Enter Final Agreed Amount:<Input placeholder="100000" type="text" className="mt-5 mb-5"onChange={e=>setenteredamount(e.target.value)}  value={enteredAmount}/></Label>
      <Label htmlFor="DeliveryDate">Select Agreed Delivery Date:
        <Input type="date" className="mt-5 mb-5" value={date} onChange={e=>setDate(e.target.value)}/>
      </Label>
  
      <div className='space-y-2'>   
       <Label>
      Upload your Official Contract:
      {imagePreview && (
        <img
          src={imagePreview}
          alt="Uploaded"
          className=" max-h-60 w-auto object-cover rounded-md border border-gray-200 mb-4"
        />
      )}
      <input type="file" className="m-3 mt-5 mb-5 block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200 focus:outline-none outline-none"
    accept="image/jpeg,image/png,image/webp,image/gif"
    onChange={handleFileChanges}
    />
    </Label>
    {uploadProgres > 0 && (
        <progress value={uploadProgres} max="100" className="progress progress-primary w-full h-3 rounded-lg mt-2"></progress>
      )}
           <div 
        onClick={()=>handleuploads()} 
        className="btn btn-sm btn-primary md:w-[400px] w-full items-center cursor-pointer text-center py-2 mt-5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-300"
      >
        Submit contract
      </div>
  
      </div>
   
        </form>
        <button
      onClick={() => document.getElementById('my_modal_4').close()}
      className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 text-gray-500 hover:text-gray-700 transition-transform transform hover:scale-110"
    >
      ✕
    </button>
      </div>
      </dialog>
   
      <dialog id="my_modal_3" className="modal ">
  <div className="modal-box relative p-6 bg-white rounded-lg shadow-lg max-w-lg w-full">
    <form method="dialog" className="space-y-4">
      {imagePreview && (
        <img
          src={imagePreview}
          alt="Uploaded"
          className="mx-auto max-h-60 w-auto object-cover rounded-md border border-gray-200 mb-4"
        />
      )}
      <input 
        type="file" 
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange} 
        className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200 focus:outline-none"
      />
      <div 
        onClick={()=>handleUpload()} 
        className="btn cursor-pointer btn-sm btn-primary text-center w-full py-2 mt-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-300"
      >
        Upload
      </div>
      {uploadProgress > 0 && (
        <progress value={uploadProgress} max="100" className="progress progress-primary w-full h-3 rounded-lg mt-2"></progress>
      )}
    </form>
    <button
      onClick={() => document.getElementById('my_modal_3').close()}
      className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 text-gray-500 hover:text-gray-700 transition-transform transform hover:scale-110"
    >
      ✕
    </button>
  </div>
</dialog>


    </div>
  )
}

export default MessageInput
