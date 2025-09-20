import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { PencilIcon, TrashIcon, PlusIcon, ArrowPathIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/AdminSidebar';
import ReactPaginate from 'react-paginate';
import { useQuery, useMutation, gql } from '@apollo/client';

// GraphQL Queries and Mutations
const GET_DEPARTMENTS = gql`
    query GetDepartments {
        allDepartements {
            edges {
                node {
                    IDDep
                    NomDep
                    Responsable
                }
            }
        }
    }
`;

const CREATE_DEPARTMENT = gql`
    mutation CreateDepartment($nom: String!, $responsable: String!) {
        createDepartement(input: { nomDep: $nom, responsable: $responsable }) {
            departement {
                IDDep
                NomDep
                Responsable
            }
        }
    }
`;

const UPDATE_DEPARTMENT = gql`
    mutation UpdateDepartment($id: ID!, $nom: String!, $responsable: String!) {
        updateDepartement(IDDep: $id, input: { nomDep: $nom, responsable: $responsable }) {
            departement {
                IDDep
                NomDep
                Responsable
            }
        }
    }
`;

const DELETE_DEPARTMENT = gql`
    mutation DeleteDepartment($id: ID!) {
        deleteDepartement(IDDep: $id) {
            success
        }
    }
`;

const Modal = ({ isOpen, onClose, children }) => {
    if (!isOpen) return null;
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto"
        >
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
                <div className="fixed inset-0 transition-opacity bg-black bg-opacity-40 backdrop-blur-sm" />
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="relative w-full max-w-md mx-auto bg-white rounded-lg shadow-lg overflow-hidden"
                >
                    {children}
                </motion.div>
            </div>
        </motion.div>
    );
};

const DepartmentForm = ({ formData, onChange, onSubmit, onClose, title }) => (
    <div className="p-6">
        <div className="absolute top-0 left-0 right-0 h-16 bg-[#4B8B32] flex items-center justify-center">
            <h2 className="text-2xl font-bold text-white">{title}</h2>
        </div>
        <form onSubmit={onSubmit}>
            <div className="mt-12 mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Nom du Département</label>
                <input
                    type="text"
                    name="nom"
                    value={formData.nom}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Responsable</label>
                <input
                    type="text"
                    name="responsable"
                    value={formData.responsable}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2                    focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg shadow hover:bg-gray-400 transition duration-150"
                >
                    Annuler
                </button>
                <button
                    type="submit"
                    className="px-4 py-2 bg-[#4B8B32] text-white rounded-lg shadow hover:bg-green-600 transition duration-150"
                >
                    {title === 'Créer un nouveau Département' ? 'Créer' : 'Mettre à jour'}
                </button>
            </div>
        </form>
    </div>
);

const DepartmentManagement = () => {
    const { loading, error, data, refetch } = useQuery(GET_DEPARTMENTS);
    const [createDepartment] = useMutation(CREATE_DEPARTMENT);
    const [updateDepartment] = useMutation(UPDATE_DEPARTMENT);
    const [deleteDepartment] = useMutation(DELETE_DEPARTMENT);

    const [modals, setModals] = useState({
        delete: false,
        edit: false,
        create: false,
    });
    const [selectedDepartment, setSelectedDepartment] = useState(null);
    const [formData, setFormData] = useState({
        nom: '',
        responsable: '',
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(0);
    const [itemsPerPage] = useState(9);

    const departments = data?.allDepartements.edges.map(edge => edge.node) || [];

    const filteredDepartments = useMemo(() => {
        return departments.filter(department =>
            department.NomDep.toLowerCase().includes(searchTerm.toLowerCase()) ||
            department.IDDep.toLowerCase().includes(searchTerm.toLowerCase()) ||
            department.Responsable.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [departments, searchTerm]);

    const indexOfLastItem = (currentPage + 1) * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredDepartments.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredDepartments.length / itemsPerPage);

    const handleModalOpen = (modalType, department = null) => {
        setModals(prev => ({ ...prev, [modalType]: true }));
        if (department) {
            setSelectedDepartment(department);
            setFormData({
                nom: department.NomDep,
                responsable: department.Responsable,
            });
        }
    };

    const handleModalClose = () => {
        setModals({ delete: false, edit: false, create: false });
        setSelectedDepartment(null);
        setFormData({ nom: '', responsable: '' });
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const { data } = await createDepartment({
                variables: {
                    nom: formData.nom,
                    responsable: formData.responsable,
                }
            });

            toast.success("Département créé avec succès !");
            handleModalClose();
            refetch();
        } catch (error) {
            toast.error("Erreur lors de la création du Département : " + error.message);
        }
    };

    const handleEdit = async (e) => {
        e.preventDefault();
        try {
            const { data } = await updateDepartment({
                variables: {
                    id: selectedDepartment.IDDep,
                    nom: formData.nom,
                    responsable: formData.responsable,
                }
            });

            toast.success("Département modifié avec succès !");
            handleModalClose();
            refetch();
        } catch (error) {
            toast.error("Erreur lors de la modification du Département : " + error.message);
        }
    };

    const handleDelete = async () => {
        try {
            await deleteDepartment({
                variables: {
                    id: selectedDepartment.IDDep 
                }
            });
            toast.success("Département supprimé avec succès !");
            handleModalClose();
            refetch();
        } catch (error) {
            toast.error("Erreur lors de la suppression du Département");
        }
    };

    const handlePageChange = (data) => {
        const selectedPage = data.selected;
        setCurrentPage(selectedPage);
    };

    return (
        <div className="flex flex-col h-screen bg-gray-100">
            <Navbar />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar />
                <div className="flex-1 overflow-auto p-6">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white mt-20 rounded-lg shadow-lg p-6 w-full"
                    >

                        <div className="flex items-center justify-between mb-4">
                            <h1 className="text-xl font-bold text-gray-900 mb-2">Gestion des Départements</h1>
                <div className="flex items-center">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Rechercher..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                                        className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                        />
                        <MagnifyingGlassIcon className="absolute top-2 right-2 w-5 h-5 text-gray-400" />
                    </div>
                    <button
                        onClick={() => handleModalOpen('create')}
                                    className="ml-4 bg-[#4B8B32] text-white p-2 rounded hover:bg-green-600 flex items-center transition duration-150"
                    >
                        <PlusIcon className="w-5 h-5 mr-2" />
                        Ajouter un Département
                    </button>
                </div>
                </div>

                {loading ? (
                    <p>Chargement...</p>
                ) : error ? (
                    <p>Erreur : {error.message}</p>
                ) : (
                        <table className="min-w-full divide-y divide-gray-200">
                         <thead className="bg-[#4B8B32] sticky top-0 z-10">
                            <tr>
                             <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Nom</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Responsable</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                            {currentItems.map(department => (
                                <tr key={department.IDDep}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{department.IDDep}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{department.NomDep}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{department.Responsable}</td>
                                    <td className="flex space-x-2">
                                        <button
                                            onClick={() => handleModalOpen('edit', department)}
                                            className="sticky fixed p-2 rounded-full text-[#4B8B32] hover:bg-green-100 transition-colors duration-200"
                                        >
                                            <PencilIcon className="w-5 h-5 inline" />
                                            
                                        </button>
                                        <button
                                            onClick={() => handleModalOpen('delete', department)}
                                            className="p-2 rounded-full text-red-600 hover:bg-red-100 transition-colors duration-200"
                                        >
                                            <TrashIcon className="w-5 h-5 inline" />
                                           
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                        {/* Pagination */}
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
                </motion.div>

                    
                {/* Modal pour créer un département */}
                <Modal isOpen={modals.create} onClose={handleModalClose}>
                    <DepartmentForm
                        formData={formData}
                        onChange={handleInputChange}
                        onSubmit={handleCreate}
                        onClose={handleModalClose}
                        title="Créer un nouveau Département"
                    />
                </Modal>

                {/* Modal pour éditer un département */}
                <Modal isOpen={modals.edit} onClose={handleModalClose}>
                    <DepartmentForm
                        formData={formData}
                        onChange={handleInputChange}
                        onSubmit={handleEdit}
                        onClose={handleModalClose}
                        title="Modifier le Département"
                    />
                </Modal>

                {/* Modal pour supprimer un département */}
                <Modal isOpen={modals.delete} onClose={handleModalClose}>
                    <div className="p-6">
                        <h2 className="text-lg font-bold mb-4">Confirmer la suppression</h2>
                        <p>Êtes-vous sûr de vouloir supprimer le département <strong>{selectedDepartment?.NomDep}</strong> ?</p>
                        <div className="flex justify-end gap-2 mt-4">
                            <button
                                type="button"
                                onClick={handleModalClose}
                                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg shadow hover:bg-gray-400 transition duration-150"
                            >
                                Annuler
                            </button>
                            <button
                                onClick={handleDelete}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition duration-150"
                            >
                                Supprimer
                            </button>
                        </div>
                    </div>
                </Modal>
            </div>
        </div>
    </div>
    );
};

export default DepartmentManagement;