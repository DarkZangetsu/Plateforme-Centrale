/* eslint-disable react/no-unescaped-entities */
/* eslint-disable react/jsx-key */
import { useState, useMemo } from 'react';
import { motion } from "framer-motion";
import { useQuery, useMutation } from '@apollo/client';
import { ArrowPathIcon, MagnifyingGlassIcon, ChevronUpIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { Pencil, Trash2, Users, PlusIcon } from 'lucide-react';
import ReactPaginate from 'react-paginate';
import { useTable, useSortBy } from 'react-table';
import AdminSidebar from "../../components/AdminSidebar";
import Navbar from "../../components/Navbar";
import { GET_USERS, DELETE_USER } from './graphql-queries';
import UserModal from '../../components/UserModal';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const Utilisateurs = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(0);
    const usersPerPage = 6;

    // State for edit modal
    const [selectedUser, setSelectedUser] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Queries and Mutations
    const { loading, error, data, refetch } = useQuery(GET_USERS);
    const [deleteUser, { loading: deleteLoading }] = useMutation(DELETE_USER, {
        onCompleted: (data) => {
            if (data.deleteUser.success) {
                toast.success('Utilisateur supprimé avec succès');
                refetch();
            } else {
                toast.error(data.deleteUser.error || 'Erreur lors de la suppression');
            }
        },
        onError: (error) => {
            toast.error('Erreur lors de la suppression de l\'utilisateur');
            console.error(error);
        }
    });

    // Empty State Component
    const EmptyState = () => (
        <div className="flex flex-col items-center justify-center py-12 ">
            <Users className="w-16 h-16 text-[#4B8B32] mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun utilisateur trouvé
            </h3>
            <p className="text-sm text-gray-500 text-center max-w-sm">
                Il n'y a actuellement aucun utilisateur dans la base de données. Vous pouvez en ajouter en utilisant le bouton ci-dessus.
            </p>
        </div>
    );

    // Transform data for the table
    const tableData = useMemo(() => {
        if (!data?.users) return [];
        return data.users.map(user => ({
            id: user.id,
            identifiant: user.identifiant,
            nom: user.nom,
            departement: user.departement,
            role: user.role
        }));
    }, [data]);

    // Filtering data
    const filteredUsers = useMemo(() => {
        return tableData.filter(user =>
            user.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.identifiant.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [tableData, searchTerm]);

    // Pagination calculations
    const {
        currentUsers,
        totalPages
    } = useMemo(() => {
        const indexOfLastUser = (currentPage + 1) * usersPerPage;
        const indexOfFirstUser = currentPage * usersPerPage;
        return {
            currentUsers: filteredUsers.slice(indexOfFirstUser, indexOfLastUser),
            totalPages: Math.ceil(filteredUsers.length / usersPerPage)
        };
    }, [filteredUsers, currentPage, usersPerPage]);

    // Define columns
    const columns = useMemo(
        () => [
            { Header: 'ID', accessor: 'id' },
            { Header: 'Identifiant', accessor: 'identifiant' },
            { Header: 'Nom', accessor: 'nom' },
            { Header: 'Département', accessor: 'departement' },
            { Header: 'Rôle', accessor: 'role' },
            { Header: 'Actions', accessor: 'actions' }
        ],
        []
    );

    // Table configuration
    const tableInstance = useTable(
        {
            columns,
            data: currentUsers,
            initialState: { pageSize: usersPerPage }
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

    // Edit User Handler
    const handleEditUser = (user) => {
      setSelectedUser(user); 
      setIsModalOpen(true);
    };

    // Delete User Handler
    const handleDeleteUser = (userId) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
            deleteUser({ 
                variables: { id: userId },
                update: (cache) => {
                    // Manually update the cache to remove the deleted user
                    const existingUsers = cache.readQuery({ query: GET_USERS });
                    const newUsers = existingUsers.users.filter(user => user.id !== userId);
                    cache.writeQuery({
                        query: GET_USERS,
                        data: { users: newUsers }
                    });
                }
            });
        }
    };

    // User Creation/Update Handlers
    const handleUserCreated = () => {
        setIsModalOpen(false);
        refetch();
        toast.success('Utilisateur ajouté avec succès');
    };

    const handleUserUpdated = () => {
        setIsModalOpen(false);
        setSelectedUser(null);
        refetch();
        toast.success('Utilisateur modifié avec succès');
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
                        <h1 className="text-xl font-bold text-gray-800 mb-6">Liste des Utilisateurs</h1>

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
                                        setSelectedUser(null);
                                        setIsModalOpen(true);
                                    }}
                                    className="flex items-center bg-[#4B8B32] text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                                >
                                    <PlusIcon className="w-5 h-5 mr-2" />
                                    Ajouter un Utilisateur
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
                        ) : filteredUsers.length === 0 ? (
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
                                                                        onClick={() => handleEditUser(row.original)}
                                                                    >
                                                                        <Pencil size={20} />
                                                                    </button>
                                                                    <button 
                                                                        className="text-red-600 hover:bg-red-600/10 p-2 rounded-full transition duration-300"
                                                                        title="Supprimer"
                                                                        onClick={() => handleDeleteUser(row.original.id)}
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
                        {filteredUsers.length > 0 && (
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

                    {/* User Modal */}
                    <UserModal 
                        isOpen={isModalOpen} 
                        onClose={() => {
                            setIsModalOpen(false);
                            setSelectedUser(null);
                        }}
                        onUserCreated={handleUserCreated}
                        onUserUpdate={handleUserUpdated}
                        initialData={selectedUser}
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

export default Utilisateurs;