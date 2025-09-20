import React, { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PencilIcon, TrashIcon, PlusIcon, ArrowPathIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/AdminSidebar';
import ReactPaginate from 'react-paginate';
import { useQuery, useMutation, gql } from '@apollo/client';

// GraphQL Queries and Mutations
const GET_Bureau = gql`
    query GetBureau {
        allUtilisateurs(estBureau: true) {
            edges {
                node {
                    idUser
                    nom
                    email
                    idDep {
                        id
                        NomDep
                    }
                    lieu
                }
            }
        }
    }
`;

const CREATE_Bureau = gql`
    mutation CreateBureau(
        $nom: String!, 
        $email: String!, 
        $lieu: String!, 
        $idDep: ID!, 
        $estBureau: Boolean!
    ) {
        createUtilisateur(
            input: {
                nom: $nom, 
                email: $email, 
                lieu: $lieu, 
                idDep: $idDep, 
                estBureau: $estBureau
            }
        ) {
            success
            errors
        }
    }
`;

const UPDATE_Bureau = gql`
    mutation UpdateBureau(
        $idUser: ID!,
        $nom: String!,
        $lieu: String!,
        $email: String!,
        $idDep: ID!
    ) {
        updateUtilisateur(
            input: {
                idUser: $idUser ,
                nom: $nom,
                lieu: $lieu,
                email: $email,
                idDep: $idDep
            }
        ) {
            success
            errors
        }
    }
`;

const DELETE_Bureau = gql`
    mutation DeleteBureau($id: ID!) {
        deleteUtilisateur(idUser: $id) {
            success
        }
    }
`;


const GET_DEPARTEMENT = gql`
    query MyQuery {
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

const BureauForm = ({ formData, onChange, onSubmit, onClose, title, departments }) => (
    <div className="p-6">
        <div className="absolute top-0 left-0 right-0 h-16 bg-[#4B8B32] flex items-center justify-center">
            <h2 className="text-2xl font-bold text-white">{title}</h2>
        </div>
        <form onSubmit={onSubmit}>
            <div className="mt-12 mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Nom du Bureau</label>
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
                <label className="block text-sm font-medium text-gray-700 mb-2">Département</label>
                <select
                    name="idDep"
                    value={formData.idDep}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                >
                    <option value="">Sélectionner un département</option>
                    {departments.map((dep) => (
                        <option key={dep.id} value={dep.id}>
                            {dep.NomDep}
                        </option>
                    ))}
                </select>
            </div>
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Lieu</label>
                <input
                    type="text"
                    name="lieu"
                    value={formData.lieu}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">E-mail</label>
                <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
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
                    {title === 'Créer un nouveau Bureau' ? 'Créer' : 'Mettre à jour'}
                </button>
            </div>
        </form>
    </div>
);


const Bureau = () => {
    const { loading, error, data, refetch } = useQuery(GET_Bureau);
    const { loading: loadingDepartments, error: errorDepartments, data: departmentData } = useQuery(GET_DEPARTEMENT);
    const [createBureau] = useMutation(CREATE_Bureau);
    const [updateBureau] = useMutation(UPDATE_Bureau);
    const [deleteBureau] = useMutation(DELETE_Bureau);

    const [modals, setModals] = useState({
        delete: false,
        edit: false,
        create: false,
    });
    const [selectedBureau, setSelectedBureau] = useState(null);
    const [formData, setFormData] = useState({
        nom: '',
        idDep: '',
        lieu: '',
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(0);
    const [itemsPerPage] = useState(9);

    const Bureau = data?.allUtilisateurs.edges.map(edge => edge.node) || [];

    // Fetch departments
    const departments = departmentData?.allDepartements.edges.map(edge => ({
        id: edge.node.IDDep,
        NomDep: edge.node.NomDep,
    })) || [];


    const filteredBureau = useMemo(() => {
        return Bureau.filter(Bureau =>
            Bureau.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
            Bureau.lieu.toLowerCase().includes(searchTerm.toLowerCase()) ||
            Bureau.idDep.NomDep.toLowerCase().includes(searchTerm.toLowerCase())||
            Bureau.email.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [Bureau, searchTerm]);

    const indexOfLastItem = (currentPage + 1) * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredBureau.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredBureau.length / itemsPerPage);

    const handleModalOpen = (modalType, Bureau = null) => {
        setModals(prev => ({ ...prev, [modalType]: true }));
        if (Bureau) {
            setSelectedBureau(Bureau);
            setFormData({
                nom: Bureau.nom,
                idDep: Bureau.idDep.id,
                lieu: Bureau.lieu,
                email: Bureau.email, // Ensure email is populated for edit
            });
        }
    };


    const handleModalClose = () => {
        setModals({ delete: false, edit: false, create: false });
        setSelectedBureau(null);
        setFormData({ nom: '', idDep: '', lieu: '' });
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const { data } = await createBureau({
                variables: {
                    nom: formData.nom,
                    email: formData.email,
                    lieu: formData.lieu,
                    idDep: formData.idDep,
                    estBureau: true
                }
            });

            if (data.createUtilisateur.success) {
                toast.success("Bureau créé avec succès !");
                handleModalClose();
                refetch();
            } else {
                toast.error("Erreur lors de la création du Bureau : " +
                    (data.createUtilisateur.errors || "Erreur inconnue"));
            }
        } catch (error) {
            toast.error("Erreur lors de la création du Bureau : " + error.message);
        }
    };


    const handleEdit = async (e) => {
        e.preventDefault();
        try {
            const { data } = await updateBureau({
                variables: {
                    idUser: selectedBureau.idUser, 
                    nom: formData.nom,
                    lieu: formData.lieu,
                    email: formData.email,
                    idDep: formData.idDep
                }
            });

            if (data.updateUtilisateur.success) {
                toast.success("Bureau modifié avec succès !");
                handleModalClose();
                refetch();
            } else {
                toast.error("Erreur lors de la modification du Bureau : " +
                    (data.updateUtilisateur.errors || "Erreur inconnue"));
            }
        } catch (error) {
            toast.error("Erreur lors de la modification du Bureau : " + error.message);
        }
    };


    const handleDelete = async () => {
        try {
            await deleteBureau({
                variables: {
                    id: selectedBureau.idUser
                }
            });
            toast.success("Bureau supprimé avec succès !");
            handleModalClose();
            refetch();
        } catch (error) {
            toast.error("Erreur lors de la suppression du Bureau");
        }
    };

    const handlePageChange = (data) => {
        setCurrentPage(data.selected);
    };

    if (loading) return 
    <div className="flex flex-col h-screen bg-gray-100">
        <Navbar />
        <div className="flex flex-1 overflow-hidden">
            <Sidebar />
            <div className="flex-1 overflow-auto p-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white mt-20 rounded-lg shadow-lg p-6"
                >
                    <div className="flex justify-center items-center h-64">
                        <ArrowPathIcon className="h-12 w-12 text-[#4B8B32] animate-spin" />
                    </div>

                </motion.div>
            </div>
        </div>
    </div>;
    if (error) {
        console.error("Erreur lors de la récupération des Bureau :", error);
        return <div className="flex flex-col h-screen bg-gray-100">
        <Navbar />
        <div className="flex flex-1 overflow-hidden">
            <Sidebar />
            <div className="flex-1 overflow-auto p-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white mt-20 rounded-lg shadow-lg p-6"
                >
                    <div className="flex justify-center items-center h-64">
                            <p>Erreur lors de la récupération des Bureau</p>
                    </div>

                </motion.div>
            </div>
        </div>
    </div>;
        
    }

    return (
        <div className="flex flex-col h-screen">
            <Navbar />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar />
                <div className="mt-20 flex-1 overflow-auto p-6">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white rounded-lg shadow-lg p-6"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h1 className="text-xl font-bold text-gray-900 mb-2">Gestion des Bureaux</h1>
                            <div className="flex items-center">
                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Rechercher..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                                    />
                                    <MagnifyingGlassIcon className="absolute top-1/2 right-3 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                                </div>
                                <button
                                    onClick={() => handleModalOpen('create')}
                                    className="ml-4 bg-[#4B8B32] text-white p-2 rounded hover:bg-green-600 flex items-center transition duration-150"
                                >
                                    <PlusIcon className="h-5 w-5 mr-2" />
                                    Nouveau Bureau
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-lg max-h-[500px]">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-[#4B8B32] sticky top-0 z-10">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Nom</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Département</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Lieu</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">e-mail</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {currentItems.map((Bureau) => (
                                        <tr key={Bureau.id} className="border-b hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{Bureau.idUser}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{Bureau.nom || 'N/A'}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{Bureau.idDep.NomDep || 'N/A'}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{Bureau.lieu || 'N/A'}</td>
                                            <td className="px-6 py-4 text-sm text-green-600 hover:text-green-900">{Bureau.email || 'N/A'}</td>
                                            <td className="flex space-x-2">
                                                <button
                                                    onClick={() => handleModalOpen('edit', Bureau)}
                                                    className="p-2 rounded-full text-[#4B8B32] hover:bg-gray-200 transition duration-150"
                                                >
                                                    <PencilIcon className="h-5 w-5" />
                                                </button>
                                                <button
                                                    onClick={() => handleModalOpen('delete', Bureau)}
                                                    className="p-2 rounded-full text-red-600 hover:bg-gray-200 transition duration-150"
                                                >
                                                    <TrashIcon className="h-5 w-5" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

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
                </div>
            </div>

            {/* Modal for Create */}
            <Modal isOpen={modals.create} onClose={handleModalClose}>
                <BureauForm
                    formData={formData}
                    onChange={handleInputChange}
                    onSubmit={handleCreate}
                    onClose={handleModalClose}
                    title="Créer un nouveau Bureau"
                    departments={departments}
                />
            </Modal>

            {/* Modal for Edit */}
            <Modal isOpen={modals.edit} onClose={handleModalClose}>
                <BureauForm
                    formData={formData}
                    onChange={handleInputChange}
                    onSubmit={handleEdit}
                    onClose={handleModalClose}
                    title="Modifier le Bureau"
                    departments={departments}
                />
            </Modal>

            {/* Modal for Delete Confirmation */}
            <Modal isOpen={modals.delete} onClose={handleModalClose}>
                <div className="p-6">
                    <h2 className="text-lg font-bold mb-4">Confirmation de Suppression</h2>
                    <p>Êtes-vous sûr de vouloir supprimer le Bureau <strong>{selectedBureau?.nom}</strong> ?</p>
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
    );
};

export default Bureau;