/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import logo from '../assets/LOGO-ADES_HD.png';
import { Bell, LogOut, Settings, ShieldAlert, User, Users } from 'lucide-react';

const Navbar = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationDropdownOpen, setIsNotificationDropdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [isSettingsDropdownOpen, setIsSettingsDropdownOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const [userRole, setUserRole] = useState(() => {
    const storedUser = localStorage.getItem('user');
    try {
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser.role || 'USER';
      }
      return 'USER';
    } catch (error) {
      console.error('Erreur de récupération du rôle:', error);
      return 'USER';
    }
  });

  const notifications = [
    { id: 1, message: "Nouvelle alerte de sécurité.", date: "2024-10-20" },
    { id: 2, message: "Mise à jour disponible pour le système.", date: "2024-10-21" },
  ];

  const tabRoutes = {
    0: ['/dashboard'],
    1: ['/Inventaire', '/Inventaire/Commande', '/Inventaire/Stock', '/Inventaire/Depot', '/Inventaire/Utilisateur', '/Inventaire/Attribution', "/Inventaire/Commande/Historique"],
  };

  useEffect(() => {
    const currentTab = Object.entries(tabRoutes).find(([_, routes]) =>
      routes.includes(location.pathname)
    );

    if (currentTab) {
      setActiveTab(parseInt(currentTab[0]));
    }
  }, [location.pathname]);

  const handleDashboardClick = (e) => {
    e.preventDefault();
    if (isLoggedIn) {
      navigate("/dashboard", { replace: true });
      setActiveTab(0);
    } else {
      navigate("/");
    }
  };

  const handleLogout = (e) => {
    e.preventDefault();
    localStorage.removeItem('token');
    setIsLoggedIn(false);
    return navigate('/');
  };

  const toggleProfileMenu = (e) => {
    e.preventDefault();
    setIsProfileMenuOpen(!isProfileMenuOpen);
    setIsNotificationDropdownOpen(false);
    setIsSettingsDropdownOpen(false);
  };

  const toggleNotificationDropdown = (e) => {
    e.stopPropagation();
    setIsNotificationDropdownOpen(!isNotificationDropdownOpen);
    setIsProfileMenuOpen(false);
    setIsSettingsDropdownOpen(false);
  };

  const toggleSettingsDropdown = (e) => {
    e.stopPropagation();
    setIsSettingsDropdownOpen(!isSettingsDropdownOpen);
    setIsProfileMenuOpen(false);
    setIsNotificationDropdownOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isProfileMenuOpen && !event.target.closest('.profile-menu')) {
        setIsProfileMenuOpen(false);
      }
      if (isNotificationDropdownOpen && !event.target.closest('.notification-dropdown') && !event.target.closest('.notification-button')) {
        setIsNotificationDropdownOpen(false);
      }
      if (isSettingsDropdownOpen && !event.target.closest('.settings-dropdown')) {
        setIsSettingsDropdownOpen(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [isProfileMenuOpen, isNotificationDropdownOpen, isSettingsDropdownOpen]);

  return (
    <nav className="fixed top-0 left-0 w-full z-50 bg-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <a href="#" onClick={handleDashboardClick}>
              <img className="h-12 w-auto" src={logo} alt="ADES Logo" />
            </a>
          </div>

          <div className="flex-1 text-center">
            <div className="flex justify-center space-x-4">     
               <a
                href="#"
                onClick={handleDashboardClick}
                className={`relative px-6 py-3 w-64 text-center rounded-t-lg border-b-2 transition duration-200 ${
                  activeTab === 0
                    ? 'border-green-700 bg-gray-100 text-green-700 font-bold'
                    : 'border-transparent text-gray-600 font-bold hover:bg-gray-200'
                }`}
              >
                INFRASTRUCTURE
              </a> 

              <Link
                to="/Inventaire"
                className={`relative px-6 py-3 w-64 text-center rounded-t-lg border-b-2 transition duration-200 ${
                  activeTab === 1
                    ? 'border-green-700 bg-gray-100 text-green-700 font-bold'
                    : 'border-transparent text-gray-600 font-bold hover:bg-gray-200'
                }`}
              >
                INVENTAIRE
              </Link>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            {userRole !== 'USER' && (
              <div className="relative">
                <button
                  onClick={toggleNotificationDropdown}
                  className="relative p-2 rounded-full focus:outline-none hover:bg-gray-200 transition duration-150 ease-in-out notification-button"
                >
                  <Bell size={24} className="text-gray-600" />
                  {notifications.length > 0 && (
                    <span className="absolute top-0 right-0 bg-red-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>
                {isNotificationDropdownOpen && (
                  <div className="absolute left-1/2 transform -translate-x-1/2 mt-2 w-80 bg-white border border-gray-200 rounded-md shadow-lg z-50"
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.9)' }}>
                    <div className="p-4">
                      <h3 className="font-semibold text-lg">Notifications</h3>
                      <div className="max-h-48 overflow-y-auto">
                        {notifications.map((notification) => (
                          <div key={notification.id} className="py-2 border-b">
                            <p className="text-gray-800">{notification.message}</p>
                            <span className="text-gray-500 text-xs">{notification.date}</span>
                          </div>
                        ))}
                        {notifications.length === 0 && (
                          <p className="text-gray-600">Aucune notification pour l'instant.</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="relative profile-menu">
              <button
                onClick={toggleProfileMenu}
                className="relative p-2 rounded-full focus:outline-none hover:bg-gray-200"
              >
                <User size={24} className="text-gray-600" />
              </button>
              {isProfileMenuOpen && (
                <div className="absolute left-1/2 transform -translate-x-1/2 mt-2 w-80 bg-white border border-gray-200 rounded-md shadow-lg z-50"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.9)' }}>
                  <Link to="/administration/profil" className="flex items-center px-4 py-2 text-gray-800 hover:bg-gray-100">
                    <User size={16} className="mr-2" />
                    Mon profil
                  </Link>
                  <a href="/logout" onClick={handleLogout} className="flex items-center px-4 py-2 text-gray-800 hover:bg-gray-100">
                    <LogOut size={16} className="mr-2" />
                    Se déconnecter
                  </a>
                </div>
              )}
            </div>

            {(userRole === 'SUPERADMIN' || userRole === 'ADMIN') && (
              <div className="relative settings-dropdown">
                <button
                  onClick={toggleSettingsDropdown}
                  className="relative p-2 rounded-full focus:outline-none hover:bg-gray-200"
                >
                  <Settings size={24} className="text-gray-600" />
                </button>
                {isSettingsDropdownOpen && (
                  <div
                    className="absolute left-1/2 transform -translate-x-1/2 mt-2 w-80 bg-white border border-gray-200 rounded-md shadow-lg z-50"
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.9)' }}
                  >
                    {userRole === 'SUPERADMIN' && (
                      <Link
                        to="/administration/utilisateurs"
                        className="flex items-center px-4 py-2 text-gray-800 hover:bg-gray-100"
                      >
                        <Users size={16} className="mr-2" />
                        Utilisateurs
                      </Link>
                    )}
                    <Link
                      to="/Administration"
                      className="flex items-center px-4 py-2 text-gray-800 hover:bg-gray-100"
                    >
                      <Settings size={16} className="mr-2" />
                      Administrations
                    </Link>
                    {userRole === 'SUPERADMIN' && (
                      <Link
                        to="/administration/alertes"
                        className="flex items-center px-4 py-2 text-gray-800 hover:bg-gray-100"
                      >
                        <ShieldAlert size={16} className="mr-2" />
                        Alertes
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;