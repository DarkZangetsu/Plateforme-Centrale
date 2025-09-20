import { Navigate, Outlet } from 'react-router-dom';

const ProtectedLayout = () => {
  // Vérifier si l'utilisateur est connecté
  const isAuthenticated = localStorage.getItem('token') !== null;
  
  if (!isAuthenticated) {
    // Rediriger vers la page de connexion si non authentifié
    return <Navigate to="/" replace />;
  }
  
  // Outlet permet de rendre les routes enfants
  return <Outlet />;
};

export default ProtectedLayout;