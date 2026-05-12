import { useEffect, useState } from "react";
import { auth } from "../config/firebase";

export default function useFirebaseToken() {
  const [token, setToken] = useState(null);

  useEffect(() => {
    const unsubscribe = auth.onIdTokenChanged(async (user) => {
      if (user) {
        const t = await user.getIdToken();
        setToken(t);
      } else {
        setToken(null);
      }
    });
    return () => unsubscribe();
  }, []);

  return token;
}
