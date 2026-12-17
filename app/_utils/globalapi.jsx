import { addDoc, collection, getDocs, query, updateDoc, where, doc, getDoc, writeBatch} from "firebase/firestore";
import {  db } from "@/config/firebaseConfig";
import { toast } from 'sonner';
import { forwarderDirectoryEntry } from "@/app/_utils/forwarderDirectory";
const addData=async(formData,user)=>{
    return addDoc(collection(db, "ShippingData"), {
        Commodity: formData.Commodity,
        VolumeWeight: formData.VolumeWeight,
        Dimenssion: formData.Dimenssion,
        Temprature: formData.Temprature,
        GrossWeight: formData.GrossWeight,
        HsCode: formData.HS,
        Special: formData.Special,
        Note: formData.Note,
        origin: formData.selectedCounty,
        destination: formData.destination,
        date: formData.date,
        transportation: formData.transportation,
        Switch: formData.Switch,
        transit: formData.transit,
        userId: user.uid
    });
}

  
const getDatas=async(user)=>{
    try{
        if (!user) {
            throw new Error("User not authenticated");
          }
          const userId = user.uid;
          const q = query(collection(db, "ShippingData"), where("userId", "==", userId));
          const getshipping = await getDocs(q);
          const data = [];
          getshipping.forEach((doc) => {
            data.push({ ...doc.data(), id: doc.id });
          });
          return(Array.isArray(data) ? data : [])
    }
    catch(error){console.log(error)}
}
const getUsers=async(user)=>{
  try{
      if (!user) {
          throw new Error("User not authenticated");
        }
        const userId = user.uid;
        const q = query(collection(db, "users"), where("userId", "==", userId));
        const getshipping = await getDocs(q);
        const data = [];
        getshipping.forEach((doc) => {
          data.push({ ...doc.data(), id: doc.id });
        });
        return(Array.isArray(data) ? data : [])
  }
  catch(error){}
}
const getContracts=async(user)=>{
  try{
      if (!user) {
          throw new Error("User not authenticated");
        }

  const contractsRef = collection(db, "contracts");
  const q = query(
    contractsRef,
  where('users', 'array-contains', user.uid)
  
  );

  const contractSnapshot = await getDocs(q);
  const data = [];

  contractSnapshot.forEach((doc) => {
    data.push({ ...doc.data(), id: doc.id });
  });

  return Array.isArray(data) ? data : [];
} catch (error) {
  console.error("Error fetching contracts:", error);
}
}
const UpdatingInquieries = async (formData, user, inquiryId) => {
  if (!user?.uid || !inquiryId) return false;
  try {
    await updateDoc(doc(db, "ShippingData", inquiryId), {
      Commodity: formData.Commodity, VolumeWeight: formData.VolumeWeight,
      Dimenssion: formData.Dimenssion, Temprature: formData.Temprature,
      GrossWeight: formData.GrossWeight, HsCode: formData.HS, Special: formData.Special,
      Note: formData.Note, origin: formData.selectedCounty, destination: formData.destination,
      date: formData.date, transportation: formData.transportation,
      Switch: formData.Switch, transit: formData.transit,
    });
    toast("Your enquiry was updated.");
    return true;
  } catch {
    toast("Could not update this enquiry. Please try again.");
    return false;
  }
};
const getForwardersByCountry = async (country, transportation) => {
    try {
        const q = query(collection(db, "ForwarderDirectory"), where("country", "==", country));
        const getForwarders = await getDocs(q);
        const forwarders = [];
        const transportationArray = Array.isArray(transportation) ? transportation : [transportation];

        getForwarders.forEach((doc) => {
            const data = doc.data();
            if (Array.isArray(data.transportationtype)) {
                if (transportationArray.some(t => 
                    data.transportationtype.some(tt => tt.toLowerCase().includes(t.toLowerCase()))
                )) {
                    forwarders.push({ id: doc.id, ...data });
                }
            }
        });
        return forwarders;
    } catch (error) {
        console.error("Error fetching forwarders:", error);
        throw error;
    }
};
const sendDatastofrwd=async(forwarder,user,inquiery)=>{
    try {
        const quote = doc(collection(db, "Quotes"));
        const batch = writeBatch(db);
        batch.set(quote, {
            ...inquiery,
            SupplierId: user.uid,
            forwarderId: forwarder.userId,
            forwarderName: forwarder.name,
        });
        batch.set(doc(db, "quoteAccess", quote.id), {
            supplierUid: user.uid,
            forwarderUid: forwarder.userId,
        });
        await batch.commit();
        toast("Your data sent to forwarder successfully!");
    } catch (error) {
        console.log(error);
    }
}
const EditSupplierprofile=async(FormsData,user)=>{
    try {
        const q = query(collection(db, "Suppliers"), where("userId", "==", user.uid));
        const querySnapshot = await getDocs(q);
    
        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0];
          const docRef = doc(db, "Suppliers", userDoc.id);
          await updateDoc(docRef, {
            name: FormsData.companyname || "", 
            Address: FormsData.Address || "",
            country: FormsData.selectedCounty || "",
            Phone: FormsData.Phone || "",
            Mobile: FormsData.Mobile || "",
            transportationtype: FormsData.transportation || [],
            role: "Supplier",
          });
    
          toast("Your profile updated successfully!")
        } else {
          console.error("No document found for user ID:", user.uid);
        }
      } catch (error) {
        console.error("Error updating document:", error);
      }
    
}
const EditForwarderprofile=async(FormsData,user)=>{
  try {
    const q = query(collection(db, "Forwarders"), where("userId", "==", user.uid));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      const userDoc = querySnapshot.docs[0];
      const docRef = doc(db, "Forwarders", userDoc.id);
      const profile = {
        name: FormsData.companyname || "",
        Address: FormsData.Address || "",
        country: FormsData.selectedCounty || "",
        Phone: FormsData.Phone || "",
        Mobile: FormsData.Mobile || "",
        transportationtype: FormsData.transportation || [],
        Experience: FormsData.Ex || "",
        description: FormsData.des || "",
        role: "Forwarder",
      };
      const batch = writeBatch(db);
      batch.update(docRef, profile);
      batch.set(doc(db, "ForwarderDirectory", user.uid), forwarderDirectoryEntry(profile, user.uid));
      await batch.commit();

      toast("Your profile updated successfully!")
    } else {
      console.error("No document found for user ID:", user.uid);
    }
  } catch (error) {
    console.error("Error updating document:", error);
  }

}
const fetchQuotes = async (userId) => {
  try {
    const q = query(collection(db, "Quotes"), where("forwarderId", "==", userId));
    const getQuotes = await getDocs(q);
    const quotes = [];
    getQuotes.forEach((doc) => {
      quotes.push({ id: doc.id, ...doc.data() });
    });
    return quotes;
  } catch (error) {
    console.log(error);
    return [];
  }
};
export default{
    addData,
    getDatas,
    UpdatingInquieries,
    getForwardersByCountry,
    sendDatastofrwd,
    EditSupplierprofile,
    EditForwarderprofile,
    fetchQuotes,
    getContracts,
    getUsers,
   
}