import { useEffect, useRef, useState } from "react";

const useRealTimeUpdates = (callback, interval = 120000) => {
    const [isActive, setIsActive] = useState(true);
    const timeoutRef = useRef(null);
    const callbackRef = useRef(callback);
  
    useEffect(() => {
      callbackRef.current = callback;
    }, [callback]);
  
    useEffect(() => {
      const updateData = async () => {
        if (!isActive) return;
        
        try {
          await callbackRef.current();
        } catch (error) {
          console.error("Real-time update error:", error);
        }
        
        timeoutRef.current = setTimeout(updateData, interval);
      };
  
      updateData();
  
      return () => {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
      };
    }, [interval, isActive]);
  
    return setIsActive;
};
  
export default useRealTimeUpdates;