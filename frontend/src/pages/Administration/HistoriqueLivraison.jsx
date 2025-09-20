import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/AdminSidebar";
import { DocumentArrowDownIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import apiService from '../../components/apiService';
import ReactPaginate from 'react-paginate';
import logoPath from '../../assets/LOGO-ADES_HD.png';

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

const LivraisonHistoriquePage = () => {
    const [orders, setOrders] = useState([]);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [year, setYear] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [ordersPerPage] = useState(9);
    const [isExporting, setIsExporting] = useState(false);

    const filteredOrders = useMemo(() => {
        return orders.filter(order => {
            // Convertir la date de la commande en objet Date
            const orderDate = order.DateLivraison ? new Date(order.DateLivraison) : null;

            // Convertir les dates de début et de fin en objets Date
            const start = startDate ? new Date(startDate) : null;
            const end = endDate ? new Date(endDate) : null;

            // Filtrage par année
            const yearMatch = year ? (orderDate && orderDate.getFullYear() === parseInt(year)) : true;

            // Filtrage par date de début et de fin
            const dateMatch = (!start || (orderDate && orderDate >= start)) &&
                (!end || (orderDate && orderDate <= end));

            return yearMatch && dateMatch;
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
        const fetchLivraisons = async () => {
            try {
                const allLivraisons = await apiService.getLivraisons(); 
                console.log(allLivraisons);
                setOrders(allLivraisons.edges.map(edge => edge.node));
            } catch (error) {
                console.error("Erreur lors de la récupération des livraisons :", error);
            }
        };
        fetchLivraisons();
    }, []);


    const exportToPDF = async () => {
        setIsExporting(true);

        try {
            await new Promise(resolve => setTimeout(resolve, 1000));

            const doc = new jsPDF('landscape');
            const currentYear = new Date().getFullYear();

            const pageWidth = doc.internal.pageSize.width;
            const margins = { top: 40, left: 10, right: 10, bottom: 20 };

            if (logoPath) {
                doc.addImage(logoPath, 'PNG', margins.left, margins.top - 35, 30, 30);
            }
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(16);
            doc.setTextColor(75, 139, 50);
            doc.text(`Historique des livraisons - Année : ${currentYear}`, pageWidth / 2, margins.top - 10, { align: 'center' });

            const tableData = filteredOrders.map(livraison => [
                livraison.IDLiv || 'N/A',
                livraison.IDCom?.Groupe?.NomGrp || 'N/A',
                livraison.QuantiteLivre || '0',
                livraison.Marque || 'N/A',
                livraison.Modele || 'N/A',
                livraison.DateLivraison ? new Date(livraison.DateLivraison).toLocaleDateString() : 'N/A',
                livraison.Destinataire?.nom || 'N/A'
            ]);

            doc.autoTable({
                startY: margins.top + 20,
                head: [['IDLiv', 'Groupe', 'Quantité Livrée', 'Marque', 'Modèle', 'Date de Livraison', 'Destinataire']],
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

            doc.save(`Historique_des_livraisons_${currentYear}.pdf`);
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
                        <h2 className="text-xl font-bold mb-4">Historique des livraisons</h2>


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
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Quantité Livrée</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Marque</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Modèle</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Date de Livraison</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Destinataire</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentOrders.length > 0 ? (
                                        currentOrders.map(livraison => (
                                            <tr key={livraison.IDLiv} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{livraison.IDLiv || 'N/A'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{livraison.IDCom?.Groupe?.NomGrp || 'N/A'}</td>
                                               
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{livraison.QuantiteLivre || '0'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{livraison.Marque || 'N/A'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{livraison.Modele || 'N/A'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    {livraison.DateLivraison ? new Date(livraison.DateLivraison).toLocaleDateString() : 'N/A'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    {livraison.Destinataire?.nom || 'N/A'}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="8" className="px-6 py-4 text-center text-sm text-gray-500">
                                                Aucune livraison trouvée.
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

export default LivraisonHistoriquePage;