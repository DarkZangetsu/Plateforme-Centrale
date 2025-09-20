/* eslint-disable react/prop-types */
/* eslint-disable react/no-unescaped-entities */
/* eslint-disable react/jsx-key */
import { useState, useMemo, useEffect } from 'react';
import { motion } from "framer-motion";
import { useQuery, useMutation } from '@apollo/client';
import { ArrowPathIcon, MagnifyingGlassIcon, ChevronUpIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { Pencil, Trash2, ShieldCheck, PlusIcon } from 'lucide-react';
import ReactPaginate from 'react-paginate';
import { useTable, useSortBy } from 'react-table';
import AdminSidebar from "../../components/AdminSidebar";
import Navbar from "../../components/Navbar";
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { 
  GET_PERMISSIONS, 
  CREATE_PERMISSION, 
  UPDATE_PERMISSION, 
  DELETE_PERMISSION 
} from './graphql-queries';

// Permission Modal Component
const PermissionModal = ({ 
    isOpen, 
    onClose, 
    onPermissionCreated, 
    onPermissionUpdate, 
    initialData 
  }) => {
    const [formData, setFormData] = useState({
      nom: '',
      typePermission: 'READ',
      ressource: 'MATERIEL',
      description: ''
    });
  
    // Ajouter cet useEffect
    useEffect(() => {
      if (initialData) {
        setFormData({
          nom: initialData.nom || '',
          typePermission: initialData.typePermission || 'READ',
          ressource: initialData.ressource || 'MATERIEL',
          description: initialData.description || ''
        });
      } else {
        // Réinitialiser le formulaire si aucune donnée initiale
        setFormData({
          nom: '',
          typePermission: 'READ',
          ressource: 'MATERIEL',
          description: ''
        });
      }
    }, [initialData]);

  const [createPermission] = useMutation(CREATE_PERMISSION);
  const [updatePermission] = useMutation(UPDATE_PERMISSION);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (initialData) {
        // Update existing permission
        const { data } = await updatePermission({
          variables: { 
            id: initialData.id, 
            ...formData 
          }
        });
        if (data.updatePermission.success) {
          onPermissionUpdate();
        } else {
          toast.error(data.updatePermission.message);
        }
      } else {
        // Create new permission
        const { data } = await createPermission({
          variables: formData
        });
        if (data.createPermission.success) {
          onPermissionCreated();
          // Reset form
          setFormData({
            nom: '',
            typePermission: 'READ',
            ressource: 'MATERIEL',
            description: ''
          });
        } else {
          toast.error(data.createPermission.message);
        }
      }
    } catch (error) {
      toast.error('Une erreur est survenue');
      console.error(error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <h2 className="text-xl font-bold mb-4">
          {initialData ? 'Modifier la Permission' : 'Ajouter une Permission'}
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Nom</label>
            <input
              type="text"
              value={formData.nom}
              onChange={(e) => setFormData({...formData, nom: e.target.value})}
              required
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring focus:ring-green-500 focus:ring-opacity-50"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Type de Permission</label>
            <select
              value={formData.typePermission}
              onChange={(e) => setFormData({...formData, typePermission: e.target.value})}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring focus:ring-green-500 focus:ring-opacity-50"
            >
              <option value="CREATE">Créer</option>
              <option value="READ">Lire</option>
              <option value="UPDATE">Mettre à jour</option>
              <option value="DELETE">Supprimer</option>
            </select>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Ressource</label>
            <select
              value={formData.ressource}
              onChange={(e) => setFormData({...formData, ressource: e.target.value})}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring focus:ring-green-500 focus:ring-opacity-50"
            >
              <option value="MATERIEL">Matériel</option>
              <option value="UTILISATEUR">Utilisateur</option>
            </select>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring focus:ring-green-500 focus:ring-opacity-50"
              rows="3"
            />
          </div>

          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-200 text-gray-600 px-4 py-2 rounded hover:bg-gray-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="bg-[#4B8B32] text-white px-4 py-2 rounded hover:bg-green-600"
            >
              {initialData ? 'Mettre à jour' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Main Permissions Component
const Permissions = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const permissionsPerPage = 6;

  // State for edit modal
  const [selectedPermission, setSelectedPermission] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Queries and Mutations
  const { loading, error, data, refetch } = useQuery(GET_PERMISSIONS, {
    onCompleted: (data) => {
      console.log('Données reçues:', data);
    },
    onError: (error) => {
      console.error('Erreur de requête:', error);
    }
  });
  const [deletePermission, { loading: deleteLoading }] = useMutation(DELETE_PERMISSION, {
    update(cache, { data }) {
      try {
        // Lire les permissions actuelles du cache
        const { allPermissions } = cache.readQuery({ query: GET_PERMISSIONS });
        
        // Filtrer les permissions pour supprimer celle qui vient d'être supprimée
        const updatedPermissions = allPermissions.filter(
          permission => permission.id !== data.deletePermission.id
        );
        
        // Écrire les permissions mises à jour dans le cache
        cache.writeQuery({
          query: GET_PERMISSIONS,
          data: { allPermissions: updatedPermissions }
        });
      } catch (error) {
        console.error('Erreur lors de la mise à jour du cache:', error);
      }
    },
    onCompleted: (data) => {
      if (data.deletePermission.success) {
        toast.success('Permission supprimée avec succès');
        // Vous pouvez garder refetch() si nécessaire
        refetch();
      } else {
        toast.error(data.deletePermission.message || 'Erreur lors de la suppression');
      }
    },
    onError: (error) => {
      toast.error('Erreur lors de la suppression de la permission');
      console.error('Détails de l\'erreur:', error);
    }
  });

  // Empty State Component
  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center py-12 ">
      <ShieldCheck className="w-16 h-16 text-[#4B8B32] mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        Aucune permission trouvée
      </h3>
      <p className="text-sm text-gray-500 text-center max-w-sm">
        Il n'y a actuellement aucune permission dans la base de données. Vous pouvez en ajouter en utilisant le bouton ci-dessus.
      </p>
    </div>
  );

  // Transform data for the table
  const tableData = useMemo(() => {
    // Log pour voir la structure exacte des données
    console.log('Données brutes:', data);
  
    // Vérifiez la structure réelle de votre réponse
    if (!data) return [];
    
    // Adaptez selon la structure réelle de votre réponse GraphQL
    const permissions = data.allPermissions || data.permissions || [];
    
    return permissions.map(permission => ({
      id: permission.id,
      nom: permission.nom,
      typePermission: permission.typePermission,
      ressource: permission.ressource,
      description: permission.description
    }));
  }, [data]);

  // Filtering data
  const filteredPermissions = useMemo(() => {
    return tableData.filter(permission =>
      permission.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permission.typePermission.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permission.ressource.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [tableData, searchTerm]);

  // Pagination calculations
  const {
    currentPermissions,
    totalPages
  } = useMemo(() => {
    const indexOfLastPermission = (currentPage + 1) * permissionsPerPage;
    const indexOfFirstPermission = currentPage * permissionsPerPage;
    return {
      currentPermissions: filteredPermissions.slice(indexOfFirstPermission, indexOfLastPermission),
      totalPages: Math.ceil(filteredPermissions.length / permissionsPerPage)
    };
  }, [filteredPermissions, currentPage, permissionsPerPage]);

  // Define columns
  const columns = useMemo(
    () => [
      { Header: 'Nom', accessor: 'nom' },
      { Header: 'Type de Permission', accessor: 'typePermission' },
      { Header: 'Ressource', accessor: 'ressource' },
      { Header: 'Description', accessor: 'description' },
      { Header: 'Actions', accessor: 'actions' }
    ],
    []
  );

  // Table configuration
  const tableInstance = useTable(
    {
      columns,
      data: currentPermissions,
      initialState: { pageSize: permissionsPerPage }
    },
    useSortBy
  );

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    rows,
    prepareRow,
  } = tableInstance;

  // Event Handlers
  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setCurrentPage(0);
    refetch();
  };

  // Edit Permission Handler
  const handleEditPermission = (permission) => {
    console.log('Editing permission:', permission); // Debugging log
    setSelectedPermission(permission); 
    setIsModalOpen(true);
  };

  // Delete Permission Handler
  const handleDeletePermission = (permissionId) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette permission ?')) {
      deletePermission({ 
        variables: { id: permissionId },
        update: (cache) => {
          // Manually update the cache to remove the deleted permission
          const existingPermissions = cache.readQuery({ query: GET_PERMISSIONS });
          const newPermissions = existingPermissions.allPermissions.filter(
            permission => permission.id !== permissionId
          );
          cache.writeQuery({
            query: GET_PERMISSIONS,
            data: { allPermissions: newPermissions }
          });
        }
      });
    }
  };

  // Permission Creation/Update Handlers
  const handlePermissionCreated = () => {
    setIsModalOpen(false);
    refetch();
    toast.success('Permission ajoutée avec succès');
  };

  const handlePermissionUpdated = () => {
    setIsModalOpen(false);
    setSelectedPermission(null);
    refetch();
    toast.success('Permission modifiée avec succès');
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      <div className="flex flex-1 min-h-screen overflow-hidden">
        <AdminSidebar />
        <div className="mt-20 flex-1 overflow-auto p-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-xl shadow-lg p-6 mx-auto"
          >
            <h1 className="text-xl font-bold text-gray-800 mb-6">Liste des Permissions</h1>

            {/* Toolbar */}
            <div className="mb-6 flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0">
              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-4">
                <button
                  onClick={resetFilters}
                  className="bg-gray-200 text-gray-600 p-2 rounded hover:bg-gray-300 flex items-center"
                >
                  <ArrowPathIcon className="h-5 w-5 mr-2" />
                  Réinitialiser
                </button>

                <button
                  onClick={() => {
                    setSelectedPermission(null);
                    setIsModalOpen(true);
                  }}
                  className="flex items-center bg-[#4B8B32] text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                >
                  <PlusIcon className="w-5 h-5 mr-2" />
                  Ajouter une Permission
                </button>
              </div>
            </div>

            {/* Loading, Error, and Empty States */}
            {loading ? (
              <div className="flex justify-center items-center h-32">
                <ArrowPathIcon className="h-8 w-8 text-green-500 animate-spin" />
              </div>
            ) : error ? (
              <div className="text-red-500 text-center p-4">
                Une erreur est survenue lors du chargement des données
              </div>
            ) : filteredPermissions.length === 0 ? (
              <div className="bg-white rounded-lg shadow">
                <EmptyState />
              </div>
            ) : (
              // Data Table
              <div className="overflow-x-auto bg-white rounded-lg shadow">
                <table {...getTableProps()} className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-[#4B8B32] sticky top-0 z-10">
                    {headerGroups.map(headerGroup => (
                      <tr {...headerGroup.getHeaderGroupProps()}>
                        {headerGroup.headers.map(column => (
                          <th
                            {...column.getHeaderProps(column.getSortByToggleProps())}
                            className="px-6 py-3 text-center text-xs font-medium text-white uppercase tracking-wider"
                          >
                            <div className="flex items-center space-x-1">
                              <span>{column.render('Header')}</span>
                              <span>
                                {column.isSorted ? (
                                  column.isSortedDesc ? (
                                    <ChevronDownIcon className="h-4 w-4" />
                                  ) : (
                                    <ChevronUpIcon className="h-4 w-4" />
                                  )
                                ) : (
                                  <ChevronUpIcon className="h-4 w-4 opacity-0" />
                                )}
                              </span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody {...getTableBodyProps()} className="bg-white divide-y divide-gray-200">
                    {rows.map(row => {
                      prepareRow(row);
                      return (
                        <tr {...row.getRowProps()} className="hover:bg-gray-50 transition-colors duration-200">
                          {row.cells.map(cell => (
                            <td 
                              {...cell.getCellProps()} 
                              className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-center"
                            >
                              {cell.column.id === 'actions' ? (
                                <div className="flex justify-center space-x-3">
                                  <button 
                                    className="text-[#4B8B32] hover:bg-[#4B8B32]/10 p-2 rounded-full transition duration-300"
                                    title="Modifier"
                                    onClick={() => handleEditPermission(row.original)}
                                  >
                                    <Pencil size={20} />
                                  </button>
                                  <button 
                                    className="text-red-600 hover:bg-red-600/10 p-2 rounded-full transition duration-300"
                                    title="Supprimer"
                                    onClick={() => handleDeletePermission(row.original.id)}
                                    disabled={deleteLoading}
                                  >
                                    <Trash2 size={20} />
                                  </button>
                                </div>
                              ) : (
                                cell.render('Cell')
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {filteredPermissions.length > 0 && (
              <div className="flex justify-between items-center mt-4">
                <span className="text-sm text-gray-700">
                  Page {currentPage + 1} sur {totalPages}
                </span>

                <ReactPaginate
                  previousLabel={"Précédent"}
                  nextLabel={"Suivant"}
                  breakLabel={""}
                  pageCount={totalPages}
                  marginPagesDisplayed={0}
                  pageRangeDisplayed={0}
                  onPageChange={handlePageChange}
                  containerClassName={"flex items-center "}
                  previousClassName={"mx-1"}
                  nextClassName={"mx-1"}
                  previousLinkClassName={"bg-[#4B8B32] px-4 py-2 border border-[#4B8B32] rounded-md text-white"}
                  nextLinkClassName={"bg-[#4B8B32] px-4 py-2 border border-[#4B8B32] rounded-md text-white"}
                  activeClassName={"bg-yellow-300 px-4 py-2 border border-yellow-300 rounded-md text-black hover:bg-yellow-400"}
                  disabledClassName={"opacity-50 cursor-not-allowed"}
                />
              </div>
            )}
          </motion.div>

          {/* Permission Modal */}
          <PermissionModal 
            isOpen={isModalOpen} 
            onClose={() => {
              setIsModalOpen(false);
              setSelectedPermission(null);
            }}
            onPermissionCreated={handlePermissionCreated}
            onPermissionUpdate={handlePermissionUpdated}
            initialData={selectedPermission}
          />

          {/* Toast Notifications */}
          <ToastContainer 
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="light"
          />
        </div>
      </div>
    </div>
  );
};

export default Permissions;