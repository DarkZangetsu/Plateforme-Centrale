/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import {
   BookOpenIcon ,
    PlusIcon,
   ArrowPathIcon,ArrowLeftIcon,ArrowRightIcon
} from "@heroicons/react/24/outline";
import { FaShoppingCart } from 'react-icons/fa';
import {
    Alert,
    AlertDescription
} from "@/components/ui/alert";
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'; 
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/InventaireSidebar";
import Carte from "../../../components/CommandeCarte";
import LivraisonForms from '../../../components/LivraisonForms';
import apiService from '../../../components/apiService';


const Commande = () => {   
    const [commandes, setCommandes, refetch] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deleteCommandeId, setDeleteCommandeId] = useState(null);
    const [formData, setFormData] = useState({
        Groupe: '',
        Materiel: '',
        Marque: '',
        Modele: '',
        Quantite: '',
        Budget: '',
        DateCommande: '',
        Priorite: '',
        Prevision: '',
        image: null,
        IDCom: null
    });
    const [groupesOptions, setGroupesOptions] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [imagePreview, setImagePreview] = useState(null);

    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Get today's date in YYYY-MM-DD format
    const todayDate = new Date().toISOString().split('T')[0];

    const [currentIndex, setCurrentIndex] = useState(0);
    const cardsPerSlide = 3;
    const totalSlides = Math.ceil(commandes.length / cardsPerSlide);

    const nextSlide = () => {
        setCurrentIndex((prevIndex) => (prevIndex + 1) % totalSlides);
    };

    const prevSlide = () => {
        setCurrentIndex((prevIndex) => (prevIndex - 1 + totalSlides) % totalSlides);
    };

    const displayedCommandes = commandes.slice(currentIndex * cardsPerSlide, (currentIndex + 1) * cardsPerSlide);

    // Appel de la modal pour supprimer une commande
    const openDeleteModal = (id) => {
        console.log(id);
        setDeleteCommandeId(id); // Stockez l'ID de la commande à supprimer
        setIsDeleteModalOpen(true); // Ouvrez la modal
    };

    const closeDeleteModal = () => {
        setIsDeleteModalOpen(false);
        setDeleteCommandeId(null);
    };

    const handleDelete = async (id) => {
        console.log(id);
        try {
            await apiService.supprimerCommande(id);
            await fetchCommandes();
            toast.success("Commande supprimée avec succès !");
            closeDeleteModal()
        } catch (error) {
            console.error("Erreur lors de la suppression de la commande :", error);
            setError("Erreur lors de la suppression de la commande.");
        }
    };


    const fetchGroupes = async () => {
        setLoading(true);
        try {
            const data = await apiService.getAllGroupes();
            setGroupesOptions(data.edges);
        } catch (error) {
            console.error("Erreur lors de la récupération des groupes:", error);
            setError("Erreur lors de la récupération des groupes.");
        } finally {
            setLoading(false);
        }
    };

    const fetchCommandes = async () => {
        setLoading(true);
        try {
            const data = await apiService.getNonLivreeCommandes();
            setCommandes(data.edges);
        } catch (error) {
            console.error("Erreur lors de la récupération des commandes non livrées:", error);
            setError("Erreur lors de la récupération des commandes non livrées.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGroupes();
        fetchCommandes();
        refetch;
    }, [refreshTrigger]);

    const getImageUrl = (imagePath) => {
        if (!imagePath) return null;
        if (imagePath.startsWith('http')) return imagePath;
        return `http://localhost:8000/media/${imagePath}`;
    };


    const openModal = (commande = null) => {
        if (commande && commande.node) {
            const node = commande.node;
            console.log(node);
            setFormData({
                IDCom: node.IDCom,
                Groupe: node.Groupe.IDGrp,
               
                Marque: node.Marque,
                Modele: node.Modele,
                Quantite: node.Quantite?.toString(),
                Budget: node.Budget?.toString() || 0,
                DateCommande: node.DateCommande,
                Priorite: node.Priorite,
                Prevision: node.Prevision,
                image: null
            });
            if (node.Image) {
                setImagePreview(getImageUrl(node.Image));
            } else {
                setImagePreview(null);
            }
        } else {
            setFormData({
                Groupe: '',
              
                Marque: '',
                Modele: '',
                Quantite: '',
                Budget: '',
                DateCommande: todayDate,
                Priorite: '',
                Prevision: '',
                image: '',
                IDCom: null
            });
            setImagePreview(null);
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setFormData({
            Groupe: '',
          
            Marque: '',
            Modele: '',
            Quantite: '',
            Budget: '',
            DateCommande: todayDate,
            Priorite: '',
            Prevision: '',
            image: null,
            IDCom: null
        });
        setImagePreview(null);
        setError(null);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value,
        });
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result);
                setFormData({ ...formData, image: file });
            };
            reader.readAsDataURL(file);

        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        console.log('Image being sent:', formData.image);
        try {
            if (formData.IDCom) {
                await apiService.modifierCommande(
                    formData.IDCom,
                    parseFloat(formData.Budget) || null,
                    formData.Marque,
                  
                    formData.Prevision,
                    formData.Priorite,
                    parseInt(formData.Quantite, 10),
                    formData.Groupe,
                    formData.DateCommande,
                    formData.image,
                );
                toast.success("Commande modifiée avec succès !");
            } else {
                await apiService.creerCommande(
                    
                    formData.Marque,
                    formData.Modele,
                    parseInt(formData.Quantite, 10),
                    formData.DateCommande,
                    formData.Priorite,
                    formData.Prevision,
                    parseFloat(formData.Budget),
                    formData.Groupe,
                    formData.image,
                );
                
                toast.success("Commande créer avec succès !");
            }
            await fetchCommandes();
            // window.location.reload();
            closeModal();
        } catch (error) {
            setError("Erreur lors de l'envoi des données.");
            console.error("Erreur lors de la soumission du formulaire :", error);
        } finally {
            setLoading(false);
        }
    };


    const [isDeliveryFormVisible, setDeliveryFormVisible] = useState(false);
    const [deliveryData, setDeliveryData] = useState(null);

    const handleDeliver = (data) => {
        setDeliveryData(data); 
        setDeliveryFormVisible(true); 
    };

    const handleCloseForm = async () => {
        try {
            // Incrémentez le refresh trigger
            setRefreshTrigger(prev => prev + 1);
            
            setDeliveryFormVisible(false);
            setDeliveryData(null);
            
            toast.success("Commande livrée avec succès !");
        } catch (error) {
            console.error("Erreur lors de l'actualisation des commandes après livraison:", error);
            toast.error("Impossible d'actualiser les commandes");
        }
    };
    return (
        <div className="flex flex-col min-h-screen bg-gray-50">
            <Navbar />
            <div className="flex flex-1 min-h-screen overflow-hidden">
                <Sidebar className="fixed sticky" />
                <main className="mt-20 flex flex-1 overflow-auto">
                    <div className="container mx-auto px-4 py-4">
                        {/* Header Section */}
                        <div className="mb-8">
                            <h1 className="text-xl font-bold text-gray-900 mb-2">Gestion des Commandes</h1>
                            <p className="text-gray-600">Gérez vos commandes et suivez leur état d'avancement</p>
                            {/* Action Buttons */}
                        <div className="flex justify-end mb-2">
                            <div className="flex space-x-4">
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => openModal()}
                                    className="flex items-center px-4 py-2 bg-[#4B8B32] text-white rounded-lg shadow hover:bg-[#3d7029] transition-colors duration-200"
                                >
                                    <PlusIcon className="h-5 w-5 mr-2" />
                                    Nouvelle Commande
                                </motion.button>

                                <Link
                                    to="/Inventaire/Commande/Historique"
                                    className="flex items-center px-4 py-2 bg-white text-gray-700 rounded-lg shadow hover:bg-gray-50 border border-gray-200 transition-colors duration-200"
                                >
                                        <BookOpenIcon className="h-5 w-5 mr-2" />
                                    Historique
                                </Link>
                            </div>
                        </div>
                        </div>
                        {/* Error Display */}
                        {error && (
                            <Alert variant="destructive" className="mb-6">
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}

                        {/* Orders Grid */}
                        <div className="relative">
                            <AnimatePresence>
                                {loading ? (
                                    <div className="flex justify-center items-center h-30">
                                        <ArrowPathIcon className="h-20 w-20 text-[#4B8B32] animate-spin" />
                                    </div>
                                ) : (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                                    >
                                        {commandes.length === 0 ? (
                                            <motion.div
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ duration: 0.3 }}
                                                className="col-span-full bg-gray-100 rounded-lg shadow-md flex flex-col justify-center items-center h-64 text-2xl font-semibold text-gray-600"
                                            >
                                                <FaShoppingCart className="text-4xl text-[#4B8B32] mb-4" />
                                                <span>Aucune commande en cours</span>
                                            </motion.div>
                                        ) : (
                                            displayedCommandes.map((commande) => (
                                                <motion.div
                                                    key={commande.node.IDCom}
                                                    layout
                                                    initial={{ opacity: 0, y: 20 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -20 }}
                                                    className="h-full"
                                                >
                                                    <Carte
                                                        commande={commande}
                                                        onEdit={() => openModal(commande)}
                                                        onDelete={() => openDeleteModal(commande.node.IDCom)}
                                                        onDeliver={handleDeliver}
                                                        priorityColors={{
                                                            haute: 'bg-red-100 text-red-800',
                                                            moyenne: 'bg-yellow-100 text-yellow-800',
                                                            basse: 'bg-green-100 text-green-800'
                                                        }}
                                                    />
                                                </motion.div>
                                            ))
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            
                        </div>
                        {/* Navigation */}
                            <div className="absolute bottom-4 left-70 right-20 flex justify-between  w-[90rem]">
                            <button onClick={prevSlide} disabled={currentIndex === 0} className="inline-flex items-center px-4 py-2 bg-gray-300 text-black rounded-lg shadow hover:bg-gray-100  transition-colors duration-200">
                                    <ArrowLeftIcon className="h-5 w-5 mr-2" />
                                    Précédent
                                </button>
                            <button onClick={nextSlide} disabled={currentIndex === totalSlides - 1} className="inline-flex items-center px-4 py-2 bg-gray-300 text-black rounded-lg shadow hover:bg-gray-100  transition-colors duration-200">
                                    Suivant
                                    <ArrowRightIcon className="h-5 w-5 ml-2" />
                                </button>
                            </div>

                        {isDeliveryFormVisible && (
                            <AnimatePresence>
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="fixed inset-0 z-50 overflow-y-auto"
                                >
                                   
                                    <div className="flex items-center justify-center min-h-screen px-4 pt-2 pb-10 text-center sm:p-0">
                                        <div className="fixed inset-0 transition-opacity bg-gray-900/50 backdrop-blur-sm" />

                                        <motion.div
                                            initial={{ scale: 0.95, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            exit={{ scale: 0.95, opacity: 0 }} 
                                            className="relative w-full max-w-5xl max-h-[100vh] mx-auto bg-white rounded-xl shadow-xl"
                                        >
                                            
                                            <LivraisonForms
                                                initialData={deliveryData}
                                                onSubmit={() => {
                                                    fetchCommandes();
                                                    handleCloseForm(); 
                                                }}
                                                onClose={handleCloseForm} 
                                            />
                                                                                        
                                        </motion.div>
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                            )}

                        {/* Modal Commande */}
                        <AnimatePresence>
                            {isModalOpen && (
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
                                            className="relative w-full max-w-5xl mx-auto bg-white rounded-xl shadow-xl overflow-hidden"
                                        >
                                            <div className="absolute top-0 left-0 right-0 h-16 bg-[#4B8B32]">
                                                <h2 className="text-3xl font-bold text-white mt-[10px]">
                                                    {formData.IDCom ? "Modifier la commande" : "Nouvelle commande"}
                                                </h2>
                                            </div>

                                            <div className="flex mt-16">
                                                {/* Left side - Image section */}
                                                <div className="w-1/3 p-6 border-r border-dashed border-gray-300">
                                                    <div className="flex flex-col items-center space-y-4">
                                                        <div className="w-full aspect-square rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50 overflow-hidden">
                                                            {imagePreview ? (
                                                                <img
                                                                    src={imagePreview}
                                                                    alt="Preview"
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="text-center p-4">
                                                                    <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                                                                        <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                                    </svg>
                                                                    <p className="mt-2 text-sm text-gray-500">Cliquez pour ajouter une image</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <input
                                                            id="image"
                                                            name="image"
                                                            type="file"
                                                            onChange={handleImageChange}
                                                            // value={formData.image || ''}
                                                            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#4B8B32] file:text-white hover:file:bg-[#3d7029]"
                                                        />
                                                    </div>
                                                </div>

                                                {/* Right side - Form section */}
                                                <div className="w-2/3 p-6">
                                                    <form onSubmit={handleSubmit} className="space-y-6">
                                                        {error && (
                                                            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                                                                {error}
                                                            </div>
                                                        )}

                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div className="space-y-2">
                                                                <label htmlFor="groupe" className="block text-sm font-medium text-gray-700">
                                                                    Groupe de produit
                                                                </label>
                                                                
                                                                <select
                                                                    required
                                                                    id="groupe"
                                                                    name="Groupe"
                                                                    value={formData.Groupe || ''}
                                                                    onChange={handleChange} 
                                                                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                                                                >
                                                                    <option value="">Sélectionnez un groupe</option>
                                                                    {groupesOptions.map(({ node }) => (
                                                                        <option key={node.IDGrp} value={node.IDGrp}>
                                                                            {node.NomGrp}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                
                                                            </div>

                                                           
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div className="space-y-2">
                                                                <label htmlFor="marque" className="block text-sm font-medium text-gray-700">
                                                                    Marque
                                                                </label>
                                                                <input
                                                                    id="marque"
                                                                    name="Marque"
                                                                    type="text"                                                                    
                                                                    value={formData.Marque || ""}
                                                                    onChange={handleChange}
                                                                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                                                                    required
                                                                />
                                                            </div>

                                                            <div className="space-y-2">
                                                                <label htmlFor="modele" className="block text-sm font-medium text-gray-700">
                                                                    Modèle
                                                                </label>
                                                                <input
                                                                    id="modele"
                                                                    name="Modele"
                                                                    type="text"
                                                                    value={formData.Modele || ""}
                                                                    onChange={handleChange}
                                                                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                                                                    required
                                                                />
                                                            </div>
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div className="space-y-2">
                                                                <label htmlFor="quantite" className="block text-sm font-medium text-gray-700">
                                                                    Quantité
                                                                </label>
                                                                <input
                                                                    id="quantite"
                                                                    name="Quantite"
                                                                    type="number"
                                                                    value={formData.Quantite || ""}
                                                                    onChange={handleChange}
                                                                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                                                                    required
                                                                />
                                                            </div>

                                                            <div className="space-y-2">
                                                                <label htmlFor="budget" className="block text-sm font-medium text-gray-700">
                                                                    Budget
                                                                </label>
                                                                <input
                                                                    id="budget"
                                                                    name="Budget"
                                                                    type="number"
                                                                    value={formData.Budget || ""}
                                                                    onChange={handleChange}
                                                                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                                                                />

                                                            </div>
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div className="space-y-2">
                                                                <label htmlFor="dateCommande" className="block text-sm font-medium text-gray-700">
                                                                    Date de commande
                                                                </label>
                                                                <input
                                                                    id="dateCommande"
                                                                    name="DateCommande"
                                                                    type="date"
                                                                    value={formData.DateCommande || ""}
                                                                    onChange={handleChange}
                                                                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                                                                    required
                                                                />
                                                            </div>

                                                            <div className="space-y-2">
                                                                <label htmlFor="priorite" className="block text-sm font-medium text-gray-700">
                                                                    Priorité
                                                                </label>
                                                                <input
                                                                    id="Priorite"
                                                                    name="Priorite"
                                                                    type="text"
                                                                    value={formData.Priorite || ""}
                                                                    onChange={handleChange}
                                                                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                                                                />

                                            
                                                            </div>
                                                        </div>

                                                        <div className="space-y-2">
                                                            <label htmlFor="prevision" className="block text-sm font-medium text-gray-700">
                                                                Prévision
                                                            </label>
                                                            <textarea
                                                                id="prevision"
                                                                name="Prevision"
                                                                value={formData.Prevision || ""}
                                                                onChange={handleChange}
                                                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                                                                rows="3"
                                                            />
                                                        </div>

                                                        <div className="flex justify-end">
                                                            <button
                                                                type="button"
                                                                onClick={closeModal}
                                                                className="mr-2 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg shadow hover:bg-gray-400 transition-colors duration-200"
                                                            >
                                                                Annuler                                                           
                                                             </button>
                                                            <button
                                                                type="submit"
                                                                className="px-4 py-2 bg-[#4B8B32] text-white rounded-lg shadow hover:bg-[#3d7029] transition-colors duration-200"
                                                            >
                                                                {formData.IDCom ? 'Mettre à jour' : "Créer la commande"}
                                                            </button>
                                                        </div>
                                                    </form>
                                                </div>
                                            </div>
                                        </motion.div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Modal for Delete Confirmation */}
                        <AnimatePresence>
                            {isDeleteModalOpen && (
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
                                            className="relative w-full max-w-md mx-auto bg-white rounded-xl shadow-xl overflow-hidden"
                                        >
                                            <div className="p-6">
                                                <h2 className="text-xl font-bold text-gray-900 mb-4">Confirmation de suppression</h2>
                                                <p className="text-gray-600 mb-6">
                                                    Êtes-vous sûr de vouloir supprimer cette commande ?
                                                </p>
                                                <div className="flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={closeDeleteModal}
                                                        className="mr-2 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg shadow hover:bg-gray-400 transition-colors duration-200"
                                                    >
                                                        Annuler
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(deleteCommandeId)} 
                                                        className="px-4 py-2 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition-colors duration-200"
                                                    >
                                                        Supprimer
                                                    </button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Commande;