/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const ROLE_ACCESS = {
  SUPERADMIN: ['SUPERADMIN', 'ADMIN', 'USER'],
  ADMIN: ['ADMIN', 'USER'],
  USER: ['USER']
};

// Component to protect routes based on user roles
const RoleBasedRoute = ({ allowedRoles }) => {

  const userJson = localStorage.getItem('user');
  const user = userJson ? JSON.parse(userJson) : null;

  const hasAccess = user && allowedRoles.includes(user.role);

  if (!user) {

    return <Navigate to="/" replace />;
  }

  if (!hasAccess) {

    return <Navigate to="/Inventaire" replace />;
  }

  return <Outlet />;
};

export default RoleBasedRoute;