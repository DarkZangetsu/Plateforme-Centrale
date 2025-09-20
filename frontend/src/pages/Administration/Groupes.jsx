/* eslint-disable react/no-unescaped-entities */
/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */
import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { PencilIcon, TrashIcon, PlusIcon, ArrowLeftIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/AdminSidebar';
import apiService from '../../components/apiService';
import ReactPaginate from 'react-paginate'; // Importer ReactPaginate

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

const GroupForm = ({ formData, onChange, onSubmit, onClose, title }) => (
    <div className="p-6">
        <div className="absolute top-0 left-0 right-0 h-16 bg-[#4B8B32] flex items-center justify-center">
            <h2 className="text-2xl font-bold text-white">{title}</h2>
        </div>
        <form onSubmit={onSubmit}>
            <div className="mt-12 mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom du groupe
                </label>
                <input
                    type="text"
                    name="NomGrp"
                    value={formData.NomGrp}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                </label>
                <textarea
                    name="Description"
                    value={formData.Description}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    rows="3"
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
                    {title === 'Créer un nouveau groupe' ? 'Créer' : 'Mettre à jour'}
                </button>
            </div>
        </form>
    </div>
);

const Groupe = () => {
    const [groups, setGroups] = useState([]);
    const [modals, setModals] = useState({
        delete: false,
        edit: false,
        create: false,
    });
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [formData, setFormData] = useState({
        NomGrp: '',
        Description: '',
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(0); // Changer à 0 pour correspondre à l'index
    const [itemsPerPage] = useState(9);

    const fetchGroups = useCallback(async () => {
        try {
            const response = await apiService.getAllGroupes();
            setGroups(response.edges.map(edge => edge.node));
        } catch (error) {
            console.error("Erreur lors de la récupération des groupes :", error);
            toast.error("Erreur lors de la récupération des groupes");
        }
    }, []);

    React.useEffect(() => {
        fetchGroups();
    }, [fetchGroups]);

    // Recherche dynamique
    const filteredGroups = useMemo(() => {
        return groups.filter(group =>
            group.NomGrp.toLowerCase().includes(searchTerm.toLowerCase()) ||
            group.Description.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [groups, searchTerm]);

    // Pagination
    const indexOfLastItem = (currentPage + 1) * itemsPerPage; // Changer à (currentPage + 1)
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredGroups.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredGroups.length / itemsPerPage);

    const handleModalOpen = (modalType, group = null) => {
        setModals(prev => ({ ...prev, [modalType]: true }));
        if (group) {
            setSelectedGroup(group);
            setFormData({
                NomGrp: group.NomGrp,
                Description: group.Description,
            });
        }
    };

    const handleModalClose = () => {
        setModals({ delete: false, edit: false, create: false });
        setSelectedGroup(null);
        setFormData({ NomGrp: '', Description: '' });
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await apiService.creerGroupe(formData);
            await fetchGroups();
            toast.success("Groupe créé avec succès !");
            handleModalClose();
        } catch (error) {
            toast.error("Erreur lors de la création du groupe");
        }
    };

    const handleEdit = async (e) => {
        e.preventDefault();
        try {
            await apiService.modifierGroupe(selectedGroup.IDGrp, formData);
            await fetchGroups();
            toast.success("Groupe modifié avec succès !");
            handleModalClose();
        } catch (error) {
            toast.error("Erreur lors de la modification du groupe");
        }
    };

    const handleDelete = async () => {
        try {
            await apiService.supprimerGroupe(selectedGroup.IDGrp);
            await fetchGroups();
            toast.success("Groupe supprimé avec succès !");
            handleModalClose();
        } catch (error) {
            toast.error("Erreur lors de la suppression du groupe");
        }
    };

    const handlePageChange = (data) => {
        setCurrentPage(data.selected); // Met à jour la page actuelle
    };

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
                            <h1 className="text-xl font-bold text-gray-900 mb-2">Gestion des Groupes</h1>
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
                                    Nouveau Groupe
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-lg max-h-[500px]">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-[#4B8B32] sticky top-0 z-10">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Groupe</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Description</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {currentItems.map((group) => (
                                        <tr key={group.IDGrp} className="border-b hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{group.IDGrp}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{group.NomGrp || 'N/A'}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{group.Description || 'N/A'}</td>
                                            <td className="flex space-x-2">
                                                <button
                                                    onClick={() => handleModalOpen('edit', group)}
                                                    className="sticky p-2 rounded-full text-[#4B8B32] hover:bg-blue-100 transition-colors duration-200"
                                                >
                                                    <PencilIcon className="h-8 w-5" />
                                                </button>
                                                <button
                                                    onClick={() => handleModalOpen('delete', group)}
                                                    className="p-2 rounded-full text-red-600 hover:bg-red-100 transition-colors duration-200"
                                                >
                                                    <TrashIcon className="h-8 w-5" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex justify-between items-center mt-4">
                            <span className="text-sm text-gray-700">
                                Page {currentPage + 1} sur {totalPages}
                            </span>

                            <ReactPaginate
                                previousLabel={"Précédent"}
                                nextLabel={"Suivant"}
                                breakLabel={""} // Pas besoin d'afficher les ellipses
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

            <AnimatePresence>
                {modals.create && (
                    <Modal isOpen={modals.create} onClose={handleModalClose}>
                        <GroupForm
                            formData={formData}
                            onChange={handleInputChange}
                            onSubmit={handleCreate}
                            onClose={handleModalClose}
                            title="Créer un nouveau groupe"
                        />
                    </Modal>
                )}

                {modals.edit && (
                    <Modal isOpen={modals.edit} onClose={handleModalClose}>
                        <GroupForm
                            formData={formData}
                            onChange={handleInputChange}
                            onSubmit={handleEdit}
                            onClose={handleModalClose}
                            title="Modifier le groupe"
                        />
                    </Modal>
                )}

                {modals.delete && (
                    <Modal isOpen={modals.delete} onClose={handleModalClose}>
                        <div className="p-6">
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Confirmation de suppression</h2>
                            <p className="text-gray-600 mb-6">
                                Êtes-vous sûr de vouloir supprimer le groupe "{selectedGroup?.NomGrp}" ?
                                Cette action est irréversible.
                            </p>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={handleModalClose}
                                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg shadow hover:bg-gray-400"
                                >
                                    Annuler
                                </button>
                                <button
                                    onClick={handleDelete}
                                    className="px-4 py-2 bg-red-600 text-white rounded-lg shadow hover:bg-red-700"
                                >
                                    Supprimer
                                </button>
                            </div>
                        </div>
                    </Modal>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Groupe;