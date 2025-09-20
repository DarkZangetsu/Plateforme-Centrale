import React, { useState } from 'react';
import {
  ShoppingCartIcon,
  UsersIcon,
  ListBulletIcon,
} from "@heroicons/react/24/outline";
import { BarChart, Monitor, BriefcaseIcon } from 'lucide-react';
import { Link, useLocation } from "react-router-dom";

// eslint-disable-next-line react/prop-types
const SidebarItem = ({ Icon, text, to, isActive }) => (
  <Link to={to}>
    <div
      className={`flex items-center space-x-2 py-3 px-4 cursor-pointer transition-colors duration-200 rounded-lg ${isActive
        ? "bg-gradient-to-r from-[#4B8B32] to-[#A9D98E] text-white"
        : "hover:bg-gray-100 hover:text-[#4B8B32]"
        }`}
    >
      <Icon className="h-6 w-6 transition-transform duration-200 ease-in-out hover:scale-110" />
      <span className="font-medium">{text}</span>
    </div>
  </Link>
);

const InventaireSidebar = () => {
  const [isOpen, setIsOpen] = useState(true); // État pour gérer l'ouverture/fermeture
  const location = useLocation();

  const isActive = (path) => {
    if (path === "/Inventaire/Commande") {
      return location.pathname.startsWith("/Inventaire/Commande");
    }
    return location.pathname === path;
  };

  return (
    <div className={`top-10 z-10 w-64 bg-white mt-20 mb-4 border border-gray-50 shadow-lg rounded-lg ${isOpen ? 'block' : 'hidden'}`}>
      <nav className="mt-12">
        <SidebarItem
          Icon={BarChart}
          text="Tableau de bord"
          to="/Inventaire"
          isActive={isActive("/Inventaire")}
        /> 
        {/* <SidebarItem
          Icon={ShoppingCartIcon}
          text="Commande"
          to="/Inventaire/Commande"
          isActive={isActive("/Inventaire/Commande")}
        /> */}
        <SidebarItem
          Icon={Monitor}
          text="Materiel"
          to="/Inventaire/Stock"
          isActive={isActive("/Inventaire/Stock")}
        />
        <SidebarItem
        Icon={UsersIcon}
        text="Détenteur"
        to="/Inventaire/Utilisateur"
        isActive={isActive("/Inventaire/Utilisateur")}
        />
        <SidebarItem
          Icon={BriefcaseIcon}
          text="Transmission"
          to="/Inventaire/Attribution"
          isActive={isActive("/Inventaire/Attribution")}
        />
      </nav>
    </div>
  );
};

export default InventaireSidebar;