/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react';
import { useLocation, Navigate } from 'react-router-dom';

const PersistentDashboard = ({ children }) => {
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const [cachedData, setCachedData] = useState(null);
  
  useEffect(() => {
    const isDashboardRoute = location.pathname === '/dashboard';
    const token = localStorage.getItem('token');
    
    if (isDashboardRoute && token) {
      // Simuler un délai minimal pour assurer le chargement des données
      const loadingTimeout = setTimeout(() => {
        setIsLoading(false);
        setIsVisible(true);
        if (!cachedData) {
          setCachedData(children);
        }
      }, 500); // Délai minimum de 500ms
      
      return () => clearTimeout(loadingTimeout);
    } else {
      setIsVisible(false);
    }
  }, [location.pathname, children, cachedData]);
  
  if (!localStorage.getItem('token')) {
    return <Navigate to="/" replace />;
  }
  
  return (
    <div 
      style={{ 
        display: isVisible ? 'block' : 'none',
        height: isVisible ? 'auto' : 0,
        overflow: 'hidden'
      }}
    >
      {isLoading ? (
        <div className="w-full h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4B8B32]"></div>
        </div>
      ) : (
        cachedData || children
      )}
    </div>
  );
};

export default PersistentDashboard;