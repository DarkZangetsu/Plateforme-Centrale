/* eslint-disable react/prop-types */
import { motion } from 'framer-motion';
import { useMutation } from '@apollo/client';
import { CREATE_USER, UPDATE_USER } from '../pages/Profil/graphql-queries';
import { X } from 'lucide-react';
import { useState, useEffect } from 'react';

const UserModal = ({ 
  isOpen, 
  onClose, 
  onUserCreated, 
  initialData = null, 
  onUserUpdate 
}) => {
  const [formData, setFormData] = useState({
    identifiant: '',
    password: '',
    nom: '',
    departement: '',
    role: 'USER'
  });

  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    if (initialData) {
      setIsEditMode(true);
      setFormData({
        identifiant: initialData.identifiant,
        nom: initialData.nom,
        departement: initialData.departement,
        role: initialData.role,
        password: '' // Keep password empty for security
      });
    } else {
      setIsEditMode(false);
      // Reset form data for new user
      setFormData({
        identifiant: '',
        password: '',
        nom: '',
        departement: '',
        role: 'USER'
      });
    }
  }, [initialData]);

  const [createUser, { loading: createLoading, error: createError }] = useMutation(CREATE_USER, {
    onCompleted: (data) => {
      if (data.createUser.success) {
        onUserCreated(data.createUser.user);
        onClose();
      }
    }
  });

  const [updateUser, { loading: updateLoading, error: updateError }] = useMutation(UPDATE_USER, {
    onCompleted: (data) => {
      if (data.updateUser.success) {
        onUserUpdate(data.updateUser.user);
        onClose();
      }
    }
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Prepare submission data
    const submissionData = { 
      ...formData,
      // Add the ID only in edit mode
      ...(initialData && { id: initialData.id })
    };
  
    // Remove password if it's empty in edit mode
    if (isEditMode && !submissionData.password) {
      delete submissionData.password;
    }
  
    if (isEditMode) {
      updateUser({
        variables: submissionData
      });
    } else {
      createUser({
        variables: submissionData
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="bg-white w-full max-w-md mx-4 rounded-xl shadow-lg p-6"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">
            {isEditMode ? 'Modifier un Utilisateur' : 'Ajouter un Utilisateur'}
          </h2>
          <button 
            onClick={onClose} 
            className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full p-2 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label 
                htmlFor="identifiant" 
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Identifiant
              </label>
              <input
                type="text"
                id="identifiant"
                name="identifiant"
                value={formData.identifiant}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>

            <div>
              <label 
                htmlFor="password" 
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                {isEditMode ? 'Nouveau Mot de passe (optionnel)' : 'Mot de passe'}
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                {...(isEditMode ? {} : { required: true })}
              />
            </div>

            <div>
              <label 
                htmlFor="nom" 
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Nom
              </label>
              <input
                type="text"
                id="nom"
                name="nom"
                value={formData.nom}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>

            <div>
              <label 
                htmlFor="departement" 
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Département
              </label>
              <input
                type="text"
                id="departement"
                name="departement"
                value={formData.departement}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>

            <div>
              <label 
                htmlFor="role" 
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Rôle
              </label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="USER">Utilisateur</option>
                <option value="ADMIN">Admin</option>
                <option value="SUPERADMIN">Super Admin</option>
              </select>
            </div>

            {(createError || updateError) && (
              <div className="text-red-500 text-sm bg-red-50 p-2 rounded-lg">
                {createError?.message || updateError?.message}
              </div>
            )}

            <div className="flex justify-end space-x-4 mt-6">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={createLoading || updateLoading}
                className="px-4 py-2 bg-[#4B8B32] text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {createLoading || updateLoading 
                  ? 'En cours...' 
                  : (isEditMode ? 'Modifier' : 'Ajouter')
                }
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default UserModal;