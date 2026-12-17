"use client";
import { useAuthState } from "react-firebase-hooks/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { auth, db } from "@/config/firebaseConfig";
import { collection, getDocsFromServer, query, where } from "firebase/firestore";

const dashboardPath = { Supplier: "/dashboard/profile", Forwarder: "/Forwarderdashboard/profile" };

const withRole = (requiredRole) => (WrappedComponent) => {
  function RoleGuard(props) {
    const [user, loading] = useAuthState(auth);
    const [decision, setDecision] = useState(null);
    const router = useRouter();
    const uid = user?.uid;

    useEffect(() => {
      if (loading || !uid) return;
      let active = true;
      async function checkRole() {
        try {
          // Match the existing sign-in lookup, including older profile document IDs.
          const snapshot = await getDocsFromServer(query(collection(db, "users"), where("userId", "==", uid)));
          if (!active) return;
          const role = snapshot.size === 1 ? snapshot.docs[0].data().role : null;
          setDecision({ uid, role });
          if (role === "Supplier" || role === "Forwarder") {
            if (role !== requiredRole) router.replace(dashboardPath[role]);
          }
        } catch {
          if (active) setDecision({ uid, role: null });
        }
      }

      checkRole();
      return () => { active = false; };
    }, [uid, loading, router]);

    if (!uid) return null;
    if (loading || decision?.uid !== uid) return <div role="status">Loading...</div>;
    if (decision.role === requiredRole) return <WrappedComponent {...props} />;
    if (decision.role === "Supplier" || decision.role === "Forwarder") {
      return <div role="status">Opening your dashboard...</div>;
    }
    return <p role="alert">We couldn’t verify your account’s dashboard access. Please try again or contact Melromin.</p>;
  }
  return RoleGuard;
};

export default withRole;
