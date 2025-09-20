import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { PencilIcon, TrashIcon, PlusIcon, ArrowPathIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/AdminSidebar';
import ReactPaginate from 'react-paginate';
import { useQuery, useMutation, gql } from '@apollo/client';

// Updated GraphQL Query
const GET_ALL_MATERIELS = gql`
  query GetAllMateriels {
    allImprimantes {
      edges {
        node {
          dateAchat
          capaciteImpressionNoir
          capaciteImpressionCouleur
          etat
          idGrp {
            NomGrp
          }
          localisation
          marque
          image
          modele
          numeroSerie
          prixAchat
          resolutionImpression
          status
          typeImprimante
          vitesseImpressionPpm
        }
      }
    }
  }
`;

// You may want to update or remove these mutations based on your backend
const CREATE_IMPRIMANTE = gql`
  mutation CreateImprimante($input: ImprimanteInput!) {
    createImprimante(input: $input) {
      success
      errors
    }
  }
`;

const UPDATE_IMPRIMANTE = gql`
  mutation UpdateImprimante($id: ID!, $input: ImprimanteInput!) {
    updateImprimante(id: $id, input: $input) {
      success
      errors
    }
  }
`;

const DELETE_IMPRIMANTE = gql`
  mutation DeleteImprimante($id: ID!) {
    deleteImprimante(id: $id) {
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
                    className="relative w-full max-w-2xl mx-auto bg-white rounded-lg shadow-lg overflow-hidden"
                >
                    {children}
                </motion.div>
            </div>
        </motion.div>
    );
};

const ImprimanteForm = ({ formData, onChange, onSubmit, onClose, title }) => (
    <div className="p-6">
        <div className="absolute top-0 left-0 right-0 h-16 bg-[#4B8B32] flex items-center justify-center">
            <h2 className="text-2xl font-bold text-white">{title}</h2>
        </div>
        <form onSubmit={onSubmit} className="mt-16 grid grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Marque</label>
                <input
                    type="text"
                    name="marque"
                    value={formData.marque}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Modèle</label>
                <input
                    type="text"
                    name="modele"
                    value={formData.modele}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Numéro de Série</label>
                <input
                    type="text"
                    name="numeroSerie"
                    value={formData.numeroSerie}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Localisation</label>
                <input
                    type="text"
                    name="localisation"
                    value={formData.localisation}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type d'Imprimante</label>
                <input
                    type="text"
                    name="typeImprimante"
                    value={formData.typeImprimante}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date d'Achat</label>
                <input
                    type="date"
                    name="dateAchat"
                    value={formData.dateAchat}
                    onChange={onChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4B8B32] transition duration-150"
                    required
                />
            </div>
            <div className="col-span-2 flex justify-end gap-2">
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
                    {title === 'Créer une nouvelle Imprimante' ? 'Créer' : 'Mettre à jour'}
                </button>
            </div>
        </form>
    </div>
);

const Imprimante = () => {
    const { loading, error, data, refetch } = useQuery(GET_ALL_MATERIELS);
    const [createImprimante] = useMutation(CREATE_IMPRIMANTE);
    const [updateImprimante] = useMutation(UPDATE_IMPRIMANTE);
    const [deleteImprimante] = useMutation(DELETE_IMPRIMANTE);

    const [modals, setModals] = useState({
        delete: false,
        edit: false,
        create: false,
    });
    const [selectedImprimante, setSelectedImprimante] = useState(null);
    const [formData, setFormData] = useState({
        marque: '',
        modele: '',
        numeroSerie: '',
        localisation: '',
        typeImprimante: '',
        dateAchat: '',
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(0);
    const [itemsPerPage] = useState(9);

    const imprimantes = data?.allImprimantes.edges.map(edge => edge.node) || [];

    const filteredImprimantes = useMemo(() => {
        return imprimantes.filter(imprimante =>
            Object.values(imprimante).some(
                val => typeof val === 'string' &&
                    val.toLowerCase().includes(searchTerm.toLowerCase())
            )
        );
    }, [imprimantes, searchTerm]);

    const indexOfLastItem = (currentPage + 1) * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredImprimantes.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredImprimantes.length / itemsPerPage);

    const handleModalOpen = (modalType, imprimante = null) => {
        setModals(prev => ({ ...prev, [modalType]: true }));
        if (imprimante) {
            setSelectedImprimante(imprimante);
            setFormData({
                marque: imprimante.marque || '',
                modele: imprimante.modele || '',
                numeroSerie: imprimante.numeroSerie || '',
                localisation: imprimante.localisation || '',
                typeImprimante: imprimante.typeImprimante || '',
                dateAchat: imprimante.dateAchat || '',
            });
        }
    };

    const handleModalClose = () => {
        setModals({ delete: false, edit: false, create: false });
        setSelectedImprimante(null);
        setFormData({
            marque: '',
            modele: '',
            numeroSerie: '',
            localisation: '',
            typeImprimante: '',
            dateAchat: '',
        });
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const { data } = await createImprimante({
                variables: {
                    input: {
                        marque: formData.marque,
                        modele: formData.modele,
                        numeroSerie: formData.numeroSerie,
                        localisation: formData.localisation,
                        typeImprimante: formData.typeImprimante,
                        dateAchat: formData.dateAchat,
                    }
                }
            });

            if (data.createImprimante.success) {
                toast.success("Imprimante créée avec succès !");
                handleModalClose();
                refetch();
            } else {
                toast.error("Erreur lors de la création de l'imprimante : " +
                    (data.createImprimante.errors || "Erreur inconnue"));
            }
        } catch (error) {
            toast.error("Erreur lors de la création de l'imprimante : " + error.message);
        }
    };

    const handleEdit = async (e) => {
        e.preventDefault();
        try {
            const { data } = await updateImprimante({
                variables: {
                    id: selectedImprimante.id,
                    input: {
                        marque: formData.marque,
                        modele: formData.modele,
                        numeroSerie: formData.numeroSerie,
                        localisation: formData.localisation,
                        typeImprimante: formData.typeImprimante,
                        dateAchat: formData.dateAchat,
                    }
                }
            });

            if (data.updateImprimante.success) {
                toast.success("Imprimante modifiée avec succès !");
                handleModalClose();
                refetch();
            } else {
                toast.error("Erreur lors de la modification de l'imprimante : " +
                    (data.updateImprimante.errors || "Erreur inconnue"));
            }
        } catch (error) {
            toast.error("Erreur lors de la modification de l'imprimante : " + error.message);
        }
    };

    const handleDelete = async () => {
        try {
            await deleteImprimante({
                variables: {
                    id: selectedImprimante.id
                }
            });
            toast.success("Imprimante supprimée avec succès !");
            handleModalClose();
            refetch();
        } catch (error) {
            toast.error("Erreur lors de la suppression de l'imprimante");
        }
    };

    const handlePageChange = (data) => {
        setCurrentPage(data.selected);
    };

    if (loading) return (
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
        </div>
    );

    if (error) {
        console.error("Erreur lors de la récupération des imprimantes :", error);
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
                            className="bg-white mt-20 rounded-lg shadow-lg p-6"
                        >
                            <div className="flex justify-center items-center h-64">
                                <p>Erreur lors de la récupération des imprimantes</p>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        );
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
                            <h1 className="text-xl font-bold text-gray-900 mb-2">Gestion des Imprimantes</h1>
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
                                    Nouvelle Imprimante
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-lg max-h-[500px]">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-[#4B8B32] sticky top-0 z-10">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Nom</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Modèle</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Emplacement</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Adresse IP</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {currentItems.map((imprimante) => (
                                        <tr key={imprimante.idImprimante} className="border-b hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{imprimante.idImprimante}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{imprimante.nom || 'N/A'}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{imprimante.modele || 'N/A'}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{imprimante.emplacement || 'N/A'}</td>
                                            <td className="px-6 py-4 text-sm text-gray-500">{imprimante.ip || 'N/A'}</td>
                                            <td className="flex space-x-2">
                                                <button
                                                    onClick={() => handleModalOpen('edit', imprimante)}
                                                    className="p-2 rounded-full text-[#4B8B32] hover:bg-gray-200 transition duration-150"
                                                >
                                                    <PencilIcon className="h-5 w-5" />
                                                </button>
                                                <button
                                                    onClick={() => handleModalOpen('delete', imprimante)}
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
                <ImprimanteForm
                    formData={formData}
                    onChange={handleInputChange}
                    onSubmit={handleCreate}
                    onClose={handleModalClose}
                    title="Créer une nouvelle Imprimante"
                />
            </Modal>

            {/* Modal for Edit */}
            <Modal isOpen={modals.edit} onClose={handleModalClose}>
                <ImprimanteForm
                    formData={formData}
                    onChange={handleInputChange}
                    onSubmit={handleEdit}
                    onClose={handleModalClose}
                    title="Modifier l'Imprimante"
                />
            </Modal>

            {/* Modal for Delete Confirmation */}
            <Modal isOpen={modals.delete} onClose={handleModalClose}>
                <div className="p-6">
                    <h2 className="text-lg font-bold mb-4">Confirmation de Suppression</h2>
                    <p>Êtes-vous sûr de vouloir supprimer l'imprimante <strong>{selectedImprimante?.nom}</strong> ?</p>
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

export default Imprimante;