/* eslint-disable react/prop-types */
import React from 'react';
import {
  ListBulletIcon,
  UsersIcon,
  ExclamationCircleIcon,
  UserCircleIcon,
  ShoppingCartIcon,
  CubeIcon,
  UserIcon,
  PrinterIcon 
} from "@heroicons/react/24/outline";
import { Link, useLocation } from "react-router-dom";
import { BarChart, Monitor, ChevronDown, BriefcaseIcon, Home, Users, ShieldCheck } from 'lucide-react';

const SidebarItem = ({ Icon, text, to, isActive, children, isDropdown = false, onClick}) => {
  if (isDropdown) {
    return (
      <div className="px-2 group">
        <div
          onClick={onClick}
          className={`flex items-center justify-between py-3 px-4 cursor-pointer transition-colors duration-200 rounded-lg group-hover:bg-gray-100 group-hover:text-[#4B8B32] ${
            isActive
              ? "bg-gradient-to-r from-[#4B8B32] to-[#A9D98E] text-white hover:from-[#4B8B32] hover:to-[#A9D98E] hover:text-white"
              : ""
          }`}
        >
          <div className="flex items-center space-x-2">
            <Icon className="h-6 w-6 transition-transform duration-200 ease-in-out group-hover:scale-110" />
            <span className="font-medium">{text}</span>
          </div>
          <ChevronDown className={`h-4 w-4 transform transition-transform duration-200 ${children ? 'rotate-180' : ''}`} />
        </div>
        <div className={`overflow-y-auto max-h-48 transition-all duration-200 ${children ? 'scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100' : 'max-h-0'}`}>
          {children}
        </div>
      </div>
    );
  }

  return (
    <Link to={to} className="block px-2">
      <div
        className={`flex items-center space-x-2 py-3 px-4 cursor-pointer transition-colors duration-200 rounded-lg ${
          isActive
            ? "bg-gradient-to-r from-[#4B8B32] to-[#A9D98E] text-white hover:from-[#4B8B32] hover:to-[#A9D98E] hover:text-white"
            : "hover:bg-gray-100 hover:text-[#4B8B32]"
        }`}
      >
        <Icon className="h-6 w-6 transition-transform duration-200 ease-in-out hover:scale-110" />
        <span className="font-medium">{text}</span>
      </div>
    </Link>
  );
};

const SubMenuItem = ({ Icon, text, to, isActive }) => (
  <Link to={to}>
    <div
      className={`flex items-center space-x-2 py-2 px-8 cursor-pointer transition-colors duration-200 rounded-lg hover:bg-gray-50 ${
        isActive
          ? "text-[#4B8B32] font-medium"
          : "text-gray-600 hover:text-[#4B8B32]"
      }`}
    >
      {Icon && <Icon className="h-4 w-4 transition-transform duration-200 ease-in-out hover:scale-110" />}
      <span>{text}</span>
    </div>
  </Link>
);

const AdminSidebar = () => {
  const location = useLocation();
  const [isEquipmentOpen, setIsEquipmentOpen] = React.useState(false);
  const [isDetenteurOpen, setIsDetenteurOpen] = React.useState(false);
  const [isGLPIOpen, setIsGLPIOpen] = React.useState(false);

  const userRole = React.useMemo(() => {
    const storedUser = localStorage.getItem('user');
    try {
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser.role || 'USER';
      }
      return 'USER';
    } catch (error) {
      console.error('Error retrieving user role:', error);
      return 'USER';
    }
  }, []);

  const isActive = (path) => {
    return location.pathname.startsWith(path);
  };

  const isEquipmentActive = () => {
    return isActive("/administration/materiels") ||
      isActive("/administration/imprimante") ||
      isActive("/administration/ordinateurs") ||
      isActive("/administration/moniteurs") ||
      isActive("/administration/reseau") ||
      isActive("/administration/peripheriques") ||
      isActive("/administration/consommables") ||
      isActive("/administration/telephones") ||
      isActive("/administration/serveurs");
  };

  const toggleEquipment = () => {
    setIsEquipmentOpen(!isEquipmentOpen);
  };

  const isDetenteurActive = () => {
    return isActive("/administration/bureau") ||
      isActive("/administration/stock") ||
      isActive("/administration/Personnel");
  };

  const toggleDetenteur = () => {
    setIsDetenteurOpen(!isDetenteurOpen);
  };

  const isGLPIActive = () => {
    return isActive("/administration/glpi/ordinateurs");
  }

  const toggleGLPI = () => {
    setIsGLPIOpen(!isGLPIOpen);
  } 

  return (
    <div className="top-10 z-10 w-64 bg-white mt-20 mb-4 border border-gray-50 shadow-lg rounded-lg h-[calc(100vh-120px)]">
        <style>
        {`
          .scrollbar-none::-webkit-scrollbar {
            display: none;
          }
          .scrollbar-none {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}
      </style>
      <nav className="h-full overflow-y-auto px-1 py-4 space-y-1 scrollbar-none">
        {/* Groupe 1: Tableaux de bord et profil (Priorité la plus haute) */}
        <SidebarItem
          Icon={BarChart}
          text="Tableau de bord"
          to="/Administration"
          isActive={isActive("/Administration")}
        />

        <SidebarItem
          Icon={UserCircleIcon}
          text="Profil"
          to="/administration/profil"
          isActive={isActive("/administration/profil")}
        />

        {/* Groupe 2: Gestion des commandes et transmissions (Haute priorité) */}
        <SidebarItem
          Icon={ShoppingCartIcon}
          text="Commande"
          to="/administration/commande/historique"
          isActive={isActive("/administration/commande/historique")}
        />

        <SidebarItem
          Icon={BriefcaseIcon}
          text="Transmission"
          to="/administration/attribution"
          isActive={isActive("/administration/attribution")}
        />

        {/* Groupe 3: Inventaire (Priorité moyenne-haute) */}
        <SidebarItem
          Icon={ListBulletIcon}
          text="Inventaire"
          isActive={isEquipmentActive()}
          isDropdown={true}
          onClick={toggleEquipment}
        >
          {isEquipmentOpen && (
            <div className="py-2 space-y-1">
              <SubMenuItem
                Icon={Monitor}
                text="Ordinateurs"
                to="/administration/ordinateurs"
                isActive={isActive("/administration/ordinateurs")}
              />
              <SubMenuItem
                Icon={ListBulletIcon}
                text="Serveurs"
                to="/administration/serveurs"
                isActive={isActive("/administration/serveurs")}
              />
              <SubMenuItem
                Icon={ListBulletIcon}
                text="Matériels réseau"
                to="/administration/reseau"
                isActive={isActive("/administration/reseau")}
              />
              <SubMenuItem
                Icon={Monitor}
                text="Moniteurs"
                to="/administration/moniteurs"
                isActive={isActive("/administration/moniteurs")}
              />
              <SubMenuItem
                Icon={PrinterIcon}
                text="Imprimantes"
                to="/administration/imprimantes"
                isActive={isActive("/administration/imprimantes")}
              />
              <SubMenuItem
                Icon={ListBulletIcon}
                text="Périphériques"
                to="/administration/peripheriques"
                isActive={isActive("/administration/peripheriques")}
              />
              <SubMenuItem
                Icon={ListBulletIcon}
                text="Téléphones"
                to="/administration/telephones"
                isActive={isActive("/administration/telephones")}
              />
              <SubMenuItem
                Icon={ListBulletIcon}
                text="Consommables"
                to="/administration/consommables"
                isActive={isActive("/administration/consommables")}
              />
            </div>
          )}
        </SidebarItem>

        {/* Groupe 4: Gestion administrative (Priorité moyenne) */}
        {userRole === 'SUPERADMIN' && (
          <>
            <SidebarItem
              Icon={UsersIcon}
              text="Détenteurs"
              isActive={isDetenteurActive()}
              isDropdown={true}
              onClick={toggleDetenteur}
            >
              {isDetenteurOpen && (
                <div className="py-2 space-y-1">
                  <SubMenuItem
                    Icon={ExclamationCircleIcon}
                    text="Stock"
                    to="/administration/stock"
                    isActive={isActive("/administration/stock")}
                  />
                  <SubMenuItem
                    Icon={UserIcon}
                    text="Personnel"
                    to="/administration/Personnel"
                    isActive={isActive("/administration/Personnel")}
                  />
                  <SubMenuItem
                    Icon={Home}
                    text="Bureau"
                    to="/administration/bureau"
                    isActive={isActive("/administration/bureau")}
                  />
                </div>
              )}
            </SidebarItem>

            <SidebarItem
              Icon={Home}
              text="Départements"
              to="/administration/departement"
              isActive={isActive("/administration/departement")}
            />

            <SidebarItem
              Icon={CubeIcon}
              text="Groupe de matériel"
              to="/administration/groupes"
              isActive={isActive("/administration/groupes")}
            />
          </>
        )}

        {/* Groupe 5: Administration système (Priorité moyenne-basse) */}
        {userRole === 'SUPERADMIN' && (
          <>
            <SidebarItem
              Icon={Users}
              text="Utilisateurs"
              to="/administration/utilisateurs"
              isActive={isActive("/administration/utilisateurs")}
            />

            <SidebarItem
              Icon={ShieldCheck}
              text="Permissions"
              to="/administration/permissions"
              isActive={isActive("/administration/permissions")}
            />
          </>
        )}

        {/* Groupe 6: Outils supplémentaires (Priorité la plus basse) */}
        <SidebarItem
          Icon={ListBulletIcon}
          text="Decouverte GLPI"
          isActive={isGLPIActive()}
          isDropdown={true}
          onClick={toggleGLPI}
        >
          {isGLPIOpen && (
            <div className="py-2 space-y-1">
              <SubMenuItem
                Icon={ShoppingCartIcon}
                text="Ordinateurs"
                to="/administration/glpi/ordinateurs"
                isActive={isActive("/administration/glpi/ordinateurs")}
              />
              <SubMenuItem
                Icon={Monitor}
                text="Moniteurs"
                to="/administration/glpi/moniteurs"
                isActive={isActive("/administration/glpi/moniteurs")}
              />
              <SubMenuItem
                Icon={Monitor}
                text="Serveurs"
                to="/administration/glpi/serveurs"
                isActive={isActive("/administration/glpi/serveurs")}
              />
               <SubMenuItem
                Icon={Monitor}
                text="Périphériques"
                to="/administration/glpi/peripheriques"
                isActive={isActive("/administration/glpi/peripheriques")}
              />
               <SubMenuItem
                Icon={PrinterIcon}
                text="Imprimantes"
                to="/administration/glpi/imprimantes"
                isActive={isActive("/administration/glpi/imprimantes")}
              />
            </div>
          )}
        </SidebarItem>
        
      </nav>
    </div>
  );
};

export default AdminSidebar;