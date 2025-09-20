import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../../../components/Navbar";
import Sidebar from "../../../components/AdminSidebar";
import { DocumentArrowDownIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import apiService from '../../../components/apiService';
import ReactPaginate from 'react-paginate';
import logoPath from '../../../assets/LOGO-ADES_HD.png';

const LoadingOverlay = () => {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"
        >
            <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 20
                }}
                className="bg-white p-6 rounded-lg shadow-xl flex flex-col items-center"
            >
                <motion.div
                    animate={{
                        rotate: 360,
                        transition: {
                            duration: 1.5,
                            repeat: Infinity,
                            ease: "linear"
                        }
                    }}
                    className="w-12 h-12 border-4 border-[#4B8B32] border-t-transparent rounded-full mb-4"
                />
                <p className="text-[#4B8B32] font-semibold">
                    Exportation du PDF en cours...
                </p>
            </motion.div>
        </motion.div>
    );
};

const CommandeHistoriquePage = () => {
    const [orders, setOrders] = useState([]);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [year, setYear] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [ordersPerPage, setOrdersPerPage] = useState(7);
    const [isExporting, setIsExporting] = useState(false);

    const filteredOrders = useMemo(() => {
        return orders.filter(order => {
            // Convertir la date de la commande en objet Date
            const orderDate = order.DateCommande ? new Date(order.DateCommande) : null;

            // Convertir les dates de début et de fin en objets Date
            const start = startDate ? new Date(startDate) : null;
            const end = endDate ? new Date(endDate) : null;

            // Vérifier l'année
            const yearMatch = year ?
                (orderDate ? orderDate.getFullYear() === parseInt(year) : false) :
                true;

            // Filtrage par date
            const dateMatch =
                (!start || (orderDate && orderDate >= start)) &&
                (!end || (orderDate && orderDate <= end));

            return dateMatch && yearMatch;
        });
    }, [orders, startDate, endDate, year]);

    // Pagination
    const indexOfLastOrder = currentPage * ordersPerPage;
    const indexOfFirstOrder = indexOfLastOrder - ordersPerPage;
    const currentOrders = filteredOrders.slice(indexOfFirstOrder, indexOfLastOrder);

    const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);

    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
    };

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const allOrders = await apiService.getAllCommandes();
                console.log(allOrders);
                setOrders(allOrders.edges.map(edge => edge.node));
            } catch (error) {
                console.error("Erreur lors de la récupération des commandes :", error);
            }
        };
        fetchOrders();
    }, []);

    const exportToPDF = async () => {
        setIsExporting(true);

        try {
            // Simuler un délai pour l'effet de chargement
            await new Promise(resolve => setTimeout(resolve, 1000));

            const doc = new jsPDF('landscape');
            const currentYear = new Date().getFullYear();

            // Configuration des marges et positionnement
            const pageWidth = doc.internal.pageSize.width;
            const margins = {
                top: 40,
                left: 10,
                right: 10,
                bottom: 20
            };

            // En-tête avec logo et informations
            if (logoPath) {
                doc.addImage(logoPath, 'PNG', margins.left, margins.top - 35, 30, 30);
            }
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(16);
            doc.setTextColor(75, 139, 50);
            doc.text(`Historique des commandes - Année : ${currentYear}`, pageWidth / 2, margins.top - 10, { align: 'center' });

            // Préparez les données pour le tableau
            const tableData = filteredOrders.map(order => [
                order.IDCom || 'N/A',
                order.Groupe?.NomGrp || 'N/A',
                order.Quantite || '0',
                order.Marque || 'N/A',
                order.Modele || 'N/A',
                order.DateCommande ? new Date(order.DateCommande).toLocaleDateString() : 'N/A',
                order.Prevision || 'N/A'
            ]);

            // Tableau des commandes
            doc.autoTable({
                startY: margins.top + 20,
                head: [['ID', 'Groupe', 'Quantité', 'Marque', 'Modèle', 'Date', 'Prévision']],
                body: tableData,
                headStyles: {
                    fillColor: [75, 139, 50],
                    textColor: [255, 255, 255],
                    fontStyle: 'bold',
                    fontSize: 8,
                    cellPadding: 2
                },
                bodyStyles: {
                    fontSize: 7,
                    cellPadding: 1
                },
                styles: {
                    cellHeight: 6,
                    overflow: 'linebreak',
                    valign: 'middle'
                }
            });

            doc.save(`Historique_des_commandes_${currentYear}.pdf`);
        } catch (error) {
            console.error("Erreur lors de l'exportation du PDF :", error);
        } finally {
            setIsExporting(false);
        }
    };

    const reset = () => {
        setStartDate('');
        setEndDate('');
        setYear('');
        setCurrentPage(1);
    };

    return (
        <div className="flex flex-col h-screen">
            <AnimatePresence>
                {isExporting && <LoadingOverlay />}
            </AnimatePresence>

            <Navbar />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar />
                <div className="mt-20 flex-1 overflow-auto p-6 ">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white rounded-lg shadow-lg p-6"
                    >
                        <h2 className="text-xl font-bold mb-4">Historique des commandes</h2>

                        <div className="mb-4 flex flex-wrap gap-4 items-center">
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => {
                                    setStartDate(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="border rounded p-2"
                                placeholder="Date de début"
                            />
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => {
                                    setEndDate(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="border rounded p-2"
                                placeholder="Date de fin"
                            />
                            <input
                                type="number"
                                value={year}
                                onChange={(e) => {
                                    setYear(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="border rounded p-2"
                                placeholder="Année"
                                min="1900"
                                max="2099"
                            />
                            <button
                                onClick={reset}
                                className="bg-gray-700 text-white p-2 rounded hover:bg-[#4B8B32] flex items-center"
                                title="Réinitialiser les filtres"
                            >
                                <ArrowPathIcon className="h-5 w-5" />
                            </button>
                            <button
                                onClick={exportToPDF}
                                disabled={isExporting}
                                className={`bg-[#4B8B32] text-white p-2 rounded hover:bg-green-600 flex items-center 
                                    ${isExporting ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
                                Exporter PDF
                            </button>
                        </div>

                        {/* Le reste du code reste identique à l'original */}
                        <div className="overflow-x-auto bg-white rounded-lg shadow">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-[#4B8B32] sticky top-0 z-10">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Groupe</th>
                                       
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Quantité</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Marque</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Model</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Prévision</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentOrders.length > 0 ? (
                                        currentOrders.map(order => (
                                            <tr key={order.IDCom} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.IDCom}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.Groupe?.NomGrp || 'N/A'}</td>
                                                
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.Quantite || '0'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.Marque || 'N/A'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.Modele || 'N/A'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    {order.DateCommande ? new Date(order.DateCommande).toLocaleDateString() : 'N/A'}
                                                </td>
                                                <td className="px-4 py-2">{order.Prevision || 'N/A'}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="8" className="px-6 py-4 text-center text-sm text-gray-500">
                                                Aucune commande trouvée.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className="flex justify-between items-center mt-4">
                            <span className="text-sm text-gray-700">
                                Page {currentPage} sur {totalPages}
                            </span>

                            <ReactPaginate
                                previousLabel={"Précédent"}
                                nextLabel={"Suivant"}
                                breakLabel={""}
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
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default CommandeHistoriquePage;