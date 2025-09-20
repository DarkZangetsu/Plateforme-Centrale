import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ClipLoader from 'react-spinners/ClipLoader';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/AdminSidebar';
import GroupeCarte from '../../components/GroupeCarte';
import { EyeIcon, ArrowLeftIcon, PlusIcon, PencilIcon, TrashIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { Link, useLocation } from "react-router-dom";
import { BarChart, Monitor, BriefcaseIcon } from 'lucide-react';
import { InformationCircleIcon, CogIcon, CurrencyDollarIcon, ClockIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import apiService from '../../components/apiService';
import ReactPaginate from 'react-paginate';
import { Button } from '@/components/ui/button';
import MaterielFrom from '../../components/MaterielForm';
import { toast } from 'react-toastify';

const Stock = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [modals, setModals] = useState({
        delete: false,
    });
    const [selectedMaterial, setSelectedMaterial] = useState(null);
    const [view, setView] = useState("groups");
    const [selectedStatus, setSelectedStatus] = useState("Tous");
    const [groups, setGroups] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [affectations, setAffectations] = useState([]);
    const [loadingAffectations, setLoadingAffectations] = useState(false);
    const [affectationError, setAffectationError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [materialsPerPage, setMaterialsPerPage] = useState(6);

    const filteredMaterials = Array.isArray(materials) ? materials.filter(material =>
        material.idGrp.NomGrp === selectedGroup && // Filtrer par groupe
        (selectedStatus === "Tous" ||
            (selectedStatus === "HORS_SERVICE" && material.etat.toLowerCase() === "hors_service") ||
            material.status === selectedStatus) // Filtrer par statut
    ) : [];

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingMaterial, setEditingMaterial] = useState(null);

    // Récupération des matériaux
    const fetchMaterials = async () => {
        try {
            const data = await apiService.getAllMateriels();
            const materialsList = data.edges.map(edge => ({
                ...edge.node,
                historiqueAttributions: [
                    { date: '2023-01-01', description: 'Attribué à l\'utilisateur A' },
                    { date: '2023-02-01', description: 'Attribué à l\'utilisateur B' }
                ]
            }));
            setMaterials(materialsList);
        } catch (err) {
            setError(err);
            toast.error(err);
        }
    };

    // Récupération des groupes
    const fetchGroupes = async () => {
        try {
            const data = await apiService.getAllGroupes();
            setGroups(data.edges.map(edge => edge.node));
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchGroupes();
        fetchMaterials();
    }, []);

    const handleGroupClick = (group) => {
        setSelectedGroup(group);
        setView("materials");
    };


    const handleBackToGroups = () => {
        setView("groups");
        setSelectedGroup(null);
    };



    // Pagination
    const indexOfLastMaterial = currentPage * materialsPerPage;
    const indexOfFirstMaterial = indexOfLastMaterial - materialsPerPage;
    const currentMaterials = filteredMaterials.slice(indexOfFirstMaterial, indexOfLastMaterial);

    const totalPages = Math.ceil(filteredMaterials.length / materialsPerPage);


    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
    };


    if (loading) {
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
                            <ArrowPathIcon className="h-12 w-12 text-[#4B8B32] animate-spin" />
                        </div>

                    </motion.div>
                </div>
            </div>
        </div>;
    } else if (error) {
        return <div className="flex flex-col h-screen bg-gray-100">
            <Navbar />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar />
                <div className="flex-1 overflow-auto p-6">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3 }}
                        className="mt-20 col-span-full bg-gray-100 rounded-lg shadow-md flex flex-col justify-center items-center h-64 text-2xl font-semibold text-gray-600"
                    >
                        <Monitor className="h-20 w-full text-3xl text-[#4B8B32] mb-4" />
                        <span>Aucun materiel disponible</span>
                    </motion.div>
                </div>
            </div>
        </div>;
    }


    const stateColors = {
        neuf: "bg-green-100 text-green-800",
        operationnel: "bg-yellow-200 text-yellow-800",
        hors_service: "bg-red-100 text-red-800",
    };

    const getMaterialsByGroup = () => {
        return materials.reduce((acc, material) => {
            const groupName = material.idGrp.NomGrp;
            if (!acc[groupName]) {
                acc[groupName] = [];
            }
            acc[groupName].push(material);
            return acc;
        }, {});
    };

    const loadAffectationsForMaterial = async (materialId) => {
        setLoadingAffectations(true);
        setAffectationError(null);
        try {
            const response = await apiService.getAllAffectations();
            const allAffectations = response.edges.map(edge => edge.node);
            const materialAffectations = allAffectations
                .filter(affectation => affectation.Materiel.numeroSerie === materialId)
                .sort((a, b) => new Date(b.DateAff) - new Date(a.DateAff));
            setAffectations(materialAffectations);
        } catch (error) {
            setAffectationError("Erreur lors du chargement de l'historique des affectations");
            console.error("Erreur lors du chargement des affectations:", error);
        } finally {
            setLoadingAffectations(false);
        }
    };

    const getImageUrl = (imagePath) => {
        if (!imagePath) return null;
        if (imagePath.startsWith('http')) return imagePath;
        return `http://localhost:8000/media/${imagePath}`;
    };

    const handleMaterialClick = (material) => {
        console.log(material);
        setSelectedMaterial(material);
        loadAffectationsForMaterial(material.numeroSerie);
        setDetailModalOpen(true);
    };

    // Fonction utilitaire pour formater la date
    const formatDate = (dateString) => {
        if (!dateString) return 'En cours';
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };


    const renderAffectationsHistory = (materialId) => {
        if (loadingAffectations) {
            return (
                <div className="flex justify-center items-center py-8">
                    <ClipLoader color="#3498db" size={30} />
                </div>
            );
        }

        if (affectationError) {
            return (
                <div className="p-4 text-red-600 bg-red-100 rounded-lg">
                    {affectationError}
                </div>
            );
        }

        // Filtrer les affectations pour le matériel spécifique
        const filteredAffectations = affectations.filter(affectation =>
            affectation.Materiel.numeroSerie === materialId
        );

        if (filteredAffectations.length === 0) {
            return (
                <div className="p-4 text-gray-500 text-center">
                    Aucun historique des transmissions disponible pour ce matériel.
                </div>
            );
        }

        return (
            <table className="min-w-full divide-y divide-gray-200 bg-white rounded-lg shadow">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            N° Affectation
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date d'affectation
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date de retour
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Utilisateur
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Matricule
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Poste
                        </th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {filteredAffectations.map((affectation) => (
                        <tr key={affectation.IDAff} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {affectation.IDAff}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {formatDate(affectation.DateAff)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {formatDate(affectation.DateRetour)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                {affectation.IDUser.nom}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {affectation.IDUser.matricule || '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {affectation.IDUser.poste || '-'}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        );
    };



    {/* Composant réutilisable pour les champs d'information */ }
    const InfoField = ({ label, value, fullWidth = false }) => (
        <div className={`space-y-2 ${fullWidth ? "col-span-full" : ""}`}>
            <label className="block text-sm font-medium text-gray-700">{label}</label>
            <div className="bg-white px-3 py-2 rounded-lg border border-gray-200 text-gray-800">
                {value || "Non renseigné"}
            </div>
        </div>
    );


    // Fonction pour ouvrir le formulaire en mode création
    const handleCreateNew = () => {
        setEditingMaterial(null);
        setIsFormOpen(true);
    };

    // Fonction pour ouvrir le formulaire en mode édition
    const handleEdit = (material) => {
        const materialToEdit = {
            id: material.id,
            numeroSerie: material.numeroSerie,
            nomMat: material.nomMat,
            marque: material.marque,
            modele: material.modele,
            idGrp: material.idGrp,
            etat: material.etat,
            status: material.status,
            dateAchat: material.dateAchat,
            prixAchat: material.prixAchat,
            localisation: material.localisation,
            // image: null
        };
        // console.log(materialToEdit);
        setEditingMaterial(materialToEdit);
        setIsFormOpen(true);
    };

    // Fonction pour gérer la soumission du formulaire
    const handleFormSubmit = async (formData) => {
        try {
            if (editingMaterial) {
                // Mode édition
                await apiService.modifierMateriel(formData);
                toast.success("Materiel modifié avec succès !");

            } else {
                // Mode création
                const newMaterial = await apiService.creerMateriel(formData);
                toast.success("Materiel créé avec succès !");
            }
            setEditingMaterial(null);
            fetchGroupes();
            fetchMaterials();
            loadAffectationsForMaterial();
            setIsFormOpen(false);
        } catch (error) {
            setIsFormOpen(true);
            setError(error.message);
            toast.error(error.message);
        }
    };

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



    const handleModalOpen = (material) => {
        setSelectedMaterial(material);
        setModals({ delete: true });
    };

    const handleModalClose = () => {
        setModals({ delete: false });
    };

    const handleDelete = async () => {
        try {
            await apiService.supprimerMateriel(selectedMaterial.numeroSerie);
            await fetchMaterials();
            toast.success("Materiel supprimé avec succès !");
            handleModalClose();
        } catch (error) {
            toast.error("Erreur lors de la suppression du materiel");
        }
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
                        {view === "groups" ? (
                            <>
                                <div className="flex items-center justify-between mb-4">

                                    <h2 className="text-xl font-bold text-gray-900 mb-2">Gestion des Matériels</h2>
                                    <div className="relative w-full sm:w-64">
                                        <input
                                            type="text"
                                            placeholder="Rechercher un groupe..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                        />
                                        <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                                    {groups.map(group => (
                                        <GroupeCarte
                                            key={group.IDGrp}
                                            group={group}
                                            onClick={() => handleGroupClick(group.NomGrp)}
                                            materials={getMaterialsByGroup()[group.NomGrp]}
                                        />
                                    ))}

                                </div>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center justify-between mb-4">
                                    <button onClick={handleBackToGroups} className="inline-flex items-center px-4 py-2 bg-[#4B8B32] text-white rounded-lg shadow hover:bg-[#3d7029] transition-colors duration-200">
                                        <ArrowLeftIcon className="h-5 w-5 mr-2" />
                                        Retour
                                    </button>
                                    <h2 className="text-3xl font-bold text-gray-900 mb-2">{selectedGroup}</h2>
                                    <Button
                                        onClick={handleCreateNew}
                                        className="bg-[#4B8B32] hover:bg-[#3d7029]"
                                    >
                                        <PlusIcon className="h-5 w-5 mr-2" />
                                        Ajouter un matériel
                                    </Button>
                                </div>
                                <div className="mb-6 flex justify-center">
                                    <div className="flex border-b border-gray-200">
                                        {["Tous", "EN_STOCK", "ATTRIBUER", "HORS_SERVICE"].map(status => (
                                            <button
                                                key={status}
                                                className={`py-2 px-4 font-medium text-sm focus:outline-none ${selectedStatus === status
                                                    ? "border-b-2 border-green-500 text-green-600"
                                                    : "text-gray-500 hover:text-gray-700"
                                                    }`}
                                                onClick={() => setSelectedStatus(status)}
                                            >
                                                {status}
                                            </button>
                                        ))}
                                        <div className="relative w-full sm:w-64">
                                            <input
                                                type="text"
                                                placeholder="Rechercher un matériel..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                            />
                                            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                                        </div>
                                    </div>
                                </div>
                                <div className="overflow-x-auto bg-white rounded-lg shadow">
                                    <div className="overflow-y-auto">
                                        <table className="min-w-full divide-y divide-gray-200">
                                            <thead className="bg-[#4B8B32] sticky top-0 z-10">
                                                <tr>

                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Numéro de Série</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Marque</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Modèle</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Date d'Achat</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">État</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Statut</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white divide-y divide-gray-200">
                                                {currentMaterials.length > 0 ? (
                                                    currentMaterials.map(material => (
                                                        <motion.tr key={material.id} initial={{ opacity: 0, y: 20 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{ delay: material * 0.1 }}
                                                            className="hover:bg-gray-50">

                                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{material.numeroSerie}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{material.marque}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{material.modele}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{material.dateAchat}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${stateColors[material.etat.toLowerCase()]}`}>
                                                                    {material.etat}
                                                                </span>
                                                            </td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{material.status}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">

                                                                <Button
                                                                    onClick={() => handleEdit(material)}
                                                                    className="bg-white text-green-600 hover:bg-white text-green-900 transition-colors"
                                                                >
                                                                    <PencilIcon className="h-5 w-5" />

                                                                </Button>
                                                                <Button
                                                                    onClick={() => handleModalOpen(material)}
                                                                    className="bg-white text-red-900 hover:bg-white text-red-500 transition-colors"
                                                                >
                                                                    <TrashIcon className="h-5 w-5 " />
                                                                </Button>
                                                                <Button
                                                                    onClick={() => handleMaterialClick(material)}
                                                                    className="bg-white text-green-500 hover:bg-white text-green-500 transition-colors"
                                                                >
                                                                    <EyeIcon className="h-5 w-5 mr-2" />
                                                                </Button>
                                                            </td>
                                                        </motion.tr>
                                                    ))
                                                ) : (
                                                    <tr>
                                                        <td colSpan="7" className="px-6 py-4 text-center text-sm text-gray-500">
                                                            Aucun matériel trouvé.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                                {/* Pagination */}
                                <div className="flex justify-between items-center mt-4">
                                    <span className="text-sm text-gray-700">
                                        Page {currentPage} sur {totalPages}
                                    </span>
                                    <ReactPaginate
                                        previousLabel={"Précédent"}
                                        nextLabel={"Suivant"}
                                        breakLabel={""} // Pas besoin d'afficher les ellipses
                                        pageCount={totalPages}
                                        marginPagesDisplayed={0}
                                        pageRangeDisplayed={0}
                                        onPageChange={(data) => handlePageChange(data.selected + 1)}
                                        containerClassName={"flex items-center "}
                                        previousClassName={"mx-1"}
                                        nextClassName={"mx-1"}
                                        previousLinkClassName={"bg-[#4B8B32] px-4 py-2 border border-[#4B8B32] rounded-md text-white"}
                                        nextLinkClassName={"bg-[#4B8B32] px-4 py-2 border border-[#4B8B32] rounded-md text-white"}
                                        activeClassName={"bg-yellow-300 px-4 py-2 border border-yellow-300 rounded-md text-black hover:bg-yellow-400"}
                                        disabledClassName={"opacity-50 cursor-not-allowed"}
                                    />
                                </div>
                            </>
                        )}
                    </motion.div>

                    {/* Modal du formulaire */}
                    {isFormOpen && (
                        <div className="fixed inset-0 flex items-center justify-center z-50">
                            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setIsFormOpen(false)} />
                            <div className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden">
                                <div className="p-6 bg-[#4B8B32]">
                                    <div className="flex justify-between items-center">
                                        <h2 className="text-2xl font-bold text-white">
                                            {editingMaterial ? 'Modifier le matériel' : 'Ajouter un matériel'}
                                        </h2>
                                        <button
                                            onClick={() => setIsFormOpen(false)}
                                            className="text-white hover:text-gray-200 transition-colors"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                                <div className="p-6 overflow-y-auto max-h-[calc(90vh-4rem)]">
                                    <MaterielFrom
                                        initialData={editingMaterial}
                                        onSubmit={handleFormSubmit}
                                        onCancel={() => setIsFormOpen(false)}
                                        groups={groups}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                    {/* Modal for Delete Confirmation */}
                    <AnimatePresence>
                        {modals.delete && (
                            <Modal isOpen={modals.delete} onClose={handleModalClose}>
                                <div className="p-6">
                                    <h2 className="text-xl font-bold text-gray-900 mb-4">Confirmation de suppression</h2>
                                    <p className="text-gray-600 mb-6">
                                        Êtes-vous sûr de vouloir supprimer ce materiel "{selectedMaterial?.numeroSerie}" ?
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


                    {/* Modal pour afficher les détails du matériel */}
                    {detailModalOpen && (
                        <div className="fixed inset-0 flex items-center justify-center z-50">
                            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setDetailModalOpen(false)} />
                            <div className="relative bg-white rounded-lg shadow-xl w-full max-w-6xl mx-4 max-h-[90vh] overflow-hidden">
                                {/* En-tête du modal */}
                                <div className="p-6 bg-[#4B8B32]">
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <h2 className="text-2xl font-bold text-white">
                                                {selectedMaterial?.numeroSerie}
                                            </h2>
                                            <p className="text-green-100 mt-1">

                                            </p>
                                        </div>
                                        <button
                                            onClick={() => setDetailModalOpen(false)}
                                            className="text-white hover:text-gray-200 transition-colors"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                {/* Contenu du modal avec tabs */}
                                <div className="p-6 overflow-y-auto max-h-[calc(90vh-4rem)]">
                                    {error && (
                                        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                                            {error}
                                        </div>
                                    )}

                                    {selectedMaterial && (
                                        <Tabs defaultValue="general" className="w-full">
                                            <TabsList className="grid grid-cols-2 gap-4 bg-gray-100 p-1 rounded-lg mb-6 shadow-md">
                                                <TabsTrigger
                                                    value="general"
                                                    className="flex items-center justify-center p-2 rounded-lg transition-colors duration-200 ease-in-out 
                                                            data-[state=active]:bg-yellow-400 data-[state=active]:text-white 
                                                            hover:bg-yellow-300 hover:text-white"
                                                >
                                                    <InformationCircleIcon className="h-4 w-4 mr-1" />
                                                    Informations Générales
                                                </TabsTrigger>
                                                {/* <TabsTrigger
                                                    value="technical"
                                                    className="flex items-center justify-center p-2 rounded-lg transition-colors duration-200 ease-in-out 
                                                                data-[state=active]:bg-green-500 data-[state=active]:text-white 
                                                                hover:bg-green-400 hover:text-white"
                                                >
                                                    <CogIcon className="h-4 w-4 mr-1" />
                                                    Caractéristiques Techniques
                                                </TabsTrigger>
                                                <TabsTrigger
                                                    value="financial"
                                                    className="flex items-center justify-center p-2 rounded-lg transition-colors duration-200 ease-in-out 
                                                                data-[state=active]:bg-green-500 data-[state=active]:text-white 
                                                                hover:bg-green-400 hover:text-white"
                                                >
                                                    <CurrencyDollarIcon className="h-4 w-4 mr-1" />
                                                    Informations Financières
                                                </TabsTrigger> */}
                                                <TabsTrigger
                                                    value="history"
                                                    className="flex items-center justify-center p-2 rounded-lg transition-colors duration-200 ease-in-out 
                                                            data-[state=active]:bg-yellow-400 data-[state=active]:text-white 
                                                            hover:bg-yellow-300 hover:text-white"
                                                >
                                                    <ClockIcon className="h-4 w-4 mr-1" />
                                                    Historique & Maintenance
                                                </TabsTrigger>
                                            </TabsList>

                                            {/* Onglet Informations Générales */}
                                            <TabsContent value="general">
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-gray-50 p-6 rounded-lg">
                                                    {/* Colonne pour l'image */}
                                                    <div className="col-span-1 flex justify-center items-center">
                                                        {selectedMaterial?.image ? (
                                                            <img src={getImageUrl(selectedMaterial.image)} alt={selectedMaterial.idGrp.NomGrp} className="max-w-full h-auto rounded-lg shadow-md" />
                                                        ) : (
                                                            <div className="text-gray-500">Image non disponible</div>
                                                        )}
                                                    </div>

                                                    {/* Colonne pour les informations */}
                                                    <div className="col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                                                        <InfoField label="Numéro de série" value={selectedMaterial.numeroSerie} />

                                                        <InfoField label="Marque" value={selectedMaterial.marque} />
                                                        <InfoField label="Modèle" value={selectedMaterial.modele} />
                                                        <InfoField label="Catégorie" value={selectedMaterial.idGrp.NomGrp} />

                                                        <div className="space-y-2 col-span-1">
                                                            <label className="block text-sm font-medium text-gray-700">État actuel</label>
                                                            <div className="bg-white px-3 py-2 rounded-lg border border-gray-200">
                                                                <span className={`px-2 py-1 text-sm rounded-full ${stateColors[selectedMaterial.etat.toLowerCase()]}`}>
                                                                    {selectedMaterial.etat}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <InfoField label="Localisation" value={selectedMaterial.localisation} />
                                                        <InfoField label="Statut" value={selectedMaterial.status} />
                                                    </div>
                                                </div>
                                            </TabsContent>

                                            {/* Onglet Caractéristiques Techniques */}
                                            <TabsContent value="technical">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-lg">
                                                    <InfoField label="Spécifications" value={selectedMaterial.specifications} fullWidth />
                                                    <InfoField label="Configuration" value={selectedMaterial.configuration} />
                                                    <InfoField label="Version du logiciel" value={selectedMaterial.versionLogiciel} />
                                                    <InfoField label="Capacité" value={selectedMaterial.capacite} />
                                                    <InfoField label="Dimensions" value={selectedMaterial.dimensions} />
                                                    <InfoField label="Poids" value={selectedMaterial.poids} />
                                                    <InfoField label="Puissance" value={selectedMaterial.puissance} />
                                                    <InfoField label="Connectivité" value={selectedMaterial.connectivite} />
                                                </div>
                                            </TabsContent>

                                            {/* Onglet Informations Financières */}
                                            <TabsContent value="financial">
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-gray-50 p-6 rounded-lg">
                                                    <InfoField label="Date d'achat" value={selectedMaterial.dateAchat} />
                                                    <InfoField label="Prix d'achat" value={`${selectedMaterial.prixAchat} Ariary`} />
                                                    <InfoField label="Numéro de commande" value={selectedMaterial.numeroCommande} />
                                                    <InfoField label="Fournisseur" value={selectedMaterial.fournisseur} />
                                                    <InfoField label="Garantie jusqu'au" value={selectedMaterial.dateFinGarantie} />
                                                    <InfoField label="Coût maintenance annuel" value={`${selectedMaterial.coutMaintenance} Ariary`} />
                                                    <InfoField label="Numéro de contrat" value={selectedMaterial.numeroContrat} />
                                                    <InfoField label="Valeur amortie" value={`${selectedMaterial.valeurAmortie} Ariary`} />
                                                    <InfoField label="Durée d'amortissement" value={`${selectedMaterial.dureeAmortissement} ans`} />
                                                </div>
                                            </TabsContent>

                                            {/* Onglet Historique & Maintenance */}
                                            <TabsContent value="history">
                                                <div className="space-y-6">
                                                    {/* Historique des affectations */}
                                                    <div className="bg-gray-50 p-6 rounded-lg">
                                                        <h3 className="text-lg font-semibold text-gray-800 mb-4">
                                                            Historique des transmissions
                                                        </h3>
                                                        <div className="overflow-x-auto">
                                                            {renderAffectationsHistory(selectedMaterial.numeroSerie)}
                                                        </div>
                                                    </div>

                                                    {/* Historique de maintenance */}
                                                    <div className="bg-gray-50 p-6 rounded-lg">
                                                        <h3 className="text-lg font-semibold text-gray-800 mb-4">Historique de maintenance</h3>
                                                        <div className="overflow-x-auto">
                                                            <table className="min-w-full divide-y divide-gray-200 bg-white rounded-lg shadow">
                                                                <thead className="bg-gray-50">
                                                                    <tr>
                                                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                                                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Intervenant</th>
                                                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                                                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Coût</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody className="bg-white divide-y divide-gray-200">
                                                                    {selectedMaterial.historiqueMaintenance?.map((maintenance, index) => (
                                                                        <tr key={index} className="hover:bg-gray-50">
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                                                {new Date(maintenance.date).toLocaleDateString()}
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                                                {maintenance.type}
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                                                {maintenance.intervenant}
                                                                            </td>
                                                                            <td className="px-6 py-4 text-sm text-gray-500">
                                                                                {maintenance.description}
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                                                {maintenance.cout} €
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                </div>
                                            </TabsContent>
                                        </Tabs>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};

export default Stock;
 