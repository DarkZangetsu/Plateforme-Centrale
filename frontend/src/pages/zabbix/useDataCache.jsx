import { useRef } from "react";

const useDataCache = () => {
    const cache = useRef(new Map());
    const ttl = 120000; // 1 minute TTL
  
    const setCachedData = (key, data) => {
      cache.current.set(key, {
        data,
        timestamp: Date.now()
      });
    };
  
    const getCachedData = (key) => {
      const cached = cache.current.get(key);
      if (!cached) return null;
      
      if (Date.now() - cached.timestamp > ttl) {
        cache.current.delete(key);
        return null;
      }
      
      return cached.data;
    };
  
    return { setCachedData, getCachedData };
  };
  

export default useDataCache;