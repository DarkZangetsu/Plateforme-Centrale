import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from 'framer-motion';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Monitor, Loader2 } from 'lucide-react';
import { DocumentArrowDownIcon, EyeIcon } from '@heroicons/react/24/outline';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/AdminSidebar';
import apiService from '../../components/apiService';
import { toast } from 'react-toastify';
import {
    PieChart, Pie, Cell, BarChart, XAxis,
    YAxis, Bar, Legend, ResponsiveContainer, Tooltip
} from "recharts";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import logoPath from '../../assets/LOGO-ADES_HD.png';
import { ExportButtons } from '../../components/InventaireExport';
import { useQuery, gql } from '@apollo/client';
import ReactPaginate from 'react-paginate';
import Modal from '../../components/DetailAffectation';

const GET_UTILISATEUR = gql`
  query GetUtilisateur {
    allUtilisateurs {
        edges {
        node {
            poste
            numeroFlotte
            nom
            matricule
            lieu
            id
            estStockIt
            estPersonnel
            estBureau
            email
            dateEmbauche
            dateDebauche
            idDep {
                NomDep
            }
        }
        }
    }
  }
`;


const GET_ALL_AFFECTATIONS = gql`
  query MyQuery {
    allAffectations (DateRetour_Isnull: true) {
        edges {
        node {
            DateAff
            DateRetour
            Description
            IDAff
            etatAvantAffectation
            numeroSerieAffectation
            stockRetour {
            nom
            }
            Materiel {
            IMEI1
            IMEI2
            modele
            marque
            numeroSerie
            status
            idGrp {
                NomGrp
            }
            }
            IDUser {
            idUser
            matricule
            poste
            idDep {
                NomDep
            }
            nom
            }
        }
        }
    }
    }
 `;


const Administration = () => {
    const [isExporting, setIsExporting] = useState(false);
    const { loading: userLoading, data: dataUser } = useQuery(GET_UTILISATEUR);
    const { loading: affectationsLoading, data: affectationsData, refetch } = useQuery(GET_ALL_AFFECTATIONS);
    const [selectedUser, setSelectedUser] = useState(null);
    const [statsUser, setStatsUser] = useState({
        total: 0,
        Stock: 0,
        Personnel: 0,
        Bureau: 0
    });
    const [materials, setMaterials] = useState([]);
    const [livraisons, setLivraisons] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showDetails, setShowDetails] = useState(false);
    const [stats, setStats] = useState({
        total: 0,
        enStock: 0,
        attribue: 0,
        horsService: 0
    });
    const [selectedMonth, setSelectedMonth] = useState('01');
    const handleMonthChange = (month) => {
        setSelectedMonth(month);
    };

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const affectations = affectationsData?.allAffectations?.edges.map(edge => edge.node) || [];

    // Utilisez useMemo pour mémoriser le résultat
    const materialCounts = useMemo(() => {
        const materialCount = {};

        affectations.forEach(affectation => {
            const userId = affectation.IDUser.idUser;
            const userName = affectation.IDUser.nom;

            if (!materialCount[userId]) {
                materialCount[userId] = {
                    name: userName,
                    count: 0,
                    materials: []
                };
            }

            materialCount[userId].count += 1;

            materialCount[userId].materials.push({
                id: affectation.IDAff,
                groupe: affectation.Materiel.idGrp.NomGrp,
                modele: affectation.Materiel.modele,
                marque: affectation.Materiel.marque,
                numeroSerie: affectation.Materiel.numeroSerie,
                description: affectation.Description,
                etatAvantAffectation: affectation.etatAvantAffectation,
                numeroSerieAffectation: affectation.numeroSerieAffectation,
                dateAff: affectation.DateAff,
                dateRetour: affectation.DateRetour,
                userId: affectation.IDUser.idUser,
                userNom: affectation.IDUser.nom,
                userMatricule: affectation.IDUser.matricule,
                userPoste: affectation.IDUser.poste,
                userDepartement: affectation.IDUser.idDep.NomDep
            });
        });

        return Object.values(materialCount);
    }, [affectations]); // Dépendance sur affectations

    useEffect(() => {
        // materialCounts(materialCounts);
        refetch(); // Assurez-vous que refetch ne modifie pas affectations
    }, [materialCounts]); // Dépendance sur materialCounts

    const [isModalOpen, setIsModalOpen] = useState(false);


    useEffect(() => {
        if (dataUser && dataUser.allUtilisateurs) {
            const users = dataUser.allUtilisateurs.edges.map(edge => edge.node);
            const totals = {
                total: users.length,
                Stock: users.filter(user => user.estStockIt).length,
                Personnel: users.filter(user => user.estPersonnel).length,
                Bureau: users.filter(user => user.estBureau).length
            };

            setStatsUser(totals);
        }
    }, [dataUser]);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [materialsData, livraisonsData] = await Promise.all([
                // apiService.getAllMateriels(),
                apiService.getEtatStock(),
                apiService.getLivraisons(),

            ]);

            const materialsList = materialsData.edges.map(edge => ({
                ...edge.node,
                historiqueAttributions: edge.node.historiqueAttributions || []
            }));

            const livraisonsList = livraisonsData.edges.map(edge => ({
                ...edge.node,
                historiqueLivraison: edge.node.historiqueLivraison || []
            }));

            setMaterials(materialsList);
            setLivraisons(livraisonsList);

            const total = materialsList.length;
            const enStock = materialsList.filter(m => m.status === 'EN_STOCK').length;
            const attribue = materialsList.filter(m => m.status === 'ATTRIBUER').length;
            const horsService = materialsList.filter(m => m.etat === 'HORS_SERVICE').length;

            setStats({ total, enStock, attribue, horsService });
        } catch (error) {
            toast.error("Erreur lors du chargement des données");
        } finally {
            setIsLoading(false);
        }
    };

    const livraisonTriees = [...livraisons].sort((a, b) => {
        const dateA = new Date(a.DateLivraison);
        const dateB = new Date(b.DateLivraison);
        return dateB - dateA;  // Ordre décroissant
    });

    const users = dataUser?.allUtilisateurs?.edges.map(edge => edge.node) || [];



    useEffect(() => {
        fetchData();
    }, []);


    const StatCard = ({ title, value, isRed, isBlack, isYellow }) => (
        <Card className={`hover:shadow-lg transition-shadow border-t-4 
        ${isBlack ? 'border-t-gray-900' : isRed ? 'border-t-red-500' : isYellow ? 'border-t-yellow-600' : 'border-t-[#4B8B32]'}`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className={`text-sm font-medium 
                ${isBlack ? 'text-gray-900' : isRed ? 'text-red-500' : isYellow ? 'text-yellow-500' : 'text-[#4B8B32]'}`}>
                    {title}
                </CardTitle>
                <Monitor className={`h-4 w-4 
                ${isBlack ? 'text-gray-900' : isRed ? 'text-red-500' : isYellow ? 'text-yellow-500' : 'text-[#4B8B32]'}`} />
            </CardHeader>
            <CardContent>
                <div className={`text-2xl font-bold 
                ${isBlack ? 'text-gray-900' : isRed ? 'text-red-500' : isYellow ? 'text-yellow-500' : 'text-[#4B8B32]'}`}>
                    {value}
                </div>
            </CardContent>
        </Card>
    );
    const slideVariants = {
        enter: (direction) => ({
            x: direction > 0 ? 1000 : -1000,
            opacity: 0
        }),
        center: {
            zIndex: 1,
            x: 0,
            opacity: 1
        },
        exit: (direction) => ({
            zIndex: 0,
            x: direction < 0 ? 1000 : -1000,
            opacity: 0
        })
    };

    const slideTransition = {
        type: "keyframes",
        duration: 0.7,
        values: [0, 100, 0],
        ease: ["easeIn", "easeOut"]
    };

    const COLORS = ['#4B8B32', '#82c91e', '#51cf66', '#ff6b6b'];

    const barData = [
        {
            name: 'Total',
            value: statsUser.total,
            fill: '#b4ceb3'
        },
        {
            name: 'Stock',
            value: statsUser.Stock,
            fill: '#4B8B32'
        },
        {
            name: 'Personnel',
            value: statsUser.Personnel,
            fill: '#F59E0B'
        },
        {
            name: 'Bureau',
            value: statsUser.Bureau,
            fill: '#82c91e'
        }
    ];

    const pieData = [
        { name: 'En Stock', value: stats.enStock, color: '#4B8B32' },
        { name: 'Attribué', value: stats.attribue, color: '#F59E0B' },
        { name: 'Hors Service', value: stats.horsService, color: '#dc2626' }
    ];

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white p-2 shadow-lg rounded border">
                    <p className="font-semibold">{payload[0].name}</p>
                    <p className="text-[#4B8B32]">{payload[0].value} unités</p>
                </div>
            );
        }
        return null;
    };

    if (isLoading) {
        return (
            <div className="flex flex-col min-h-screen bg-gray-50">
                <Navbar />
                <div className="flex flex-1">
                    <Sidebar className="sticky" />
                    <main className="flex-1 p-6 mt-20">
                        <div className="flex h-screen items-center justify-center">
                            <Loader2 className="h-8 w-8 animate-spin text-[#4B8B32]" />
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    const MonthSelector = ({ onMonthChange }) => {
        const months = [
            { value: '01', label: 'Janvier' },
            { value: '02', label: 'Février' },
            { value: '03', label: 'Mars' },
            { value: '04', label: 'Avril' },
            { value: '05', label: 'Mai' },
            { value: '06', label: 'Juin' },
            { value: '07', label: 'Juillet' },
            { value: '08', label: 'Août' },
            { value: '09', label: 'Septembre' },
            { value: '10', label: 'Octobre' },
            { value: '11', label: 'Novembre' },
            { value: '12', label: 'Décembre' },
        ];

        return (
            <select onChange={(e) => onMonthChange(e.target.value)} className="border rounded p-2">


                {months.map((month) => (

                    <option key={month.value} value={month.value}>
                        {month.label}
                    </option>
                ))}
            </select>


        );
    };


    const exportPDF = () => {
        const input = document.getElementById('livraisons-table');
        const filteredLivraisons = livraisonTriees.filter(order => {
            const orderDate = new Date(order.DateLivraison);
            return orderDate.getMonth() + 1 === parseInt(selectedMonth);
        });

        if (filteredLivraisons.length === 0) {
            toast.error("Aucune livraison trouvée pour ce mois.");
            return;
        }

        const monthNames = [
            "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
            "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
        ];

        const monthName = monthNames[parseInt(selectedMonth) - 1];
        const year = new Date().getFullYear();
        setIsExporting(true);
        html2canvas(input).then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');

            const pageWidth = pdf.internal.pageSize.width;
            const pageHeight = pdf.internal.pageSize.height; // Added this line

            const logoImg = logoPath;
            const logoWidth = 40;
            const logoHeight = 40;

            // Positionnement du logo à droite
            pdf.addImage(logoImg, 'PNG', pageWidth - logoWidth - 10, 10, logoWidth, logoHeight);

            // Titre en vert avec décalage vers le bas
            pdf.setTextColor(44, 134, 13); // Vert forêt
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(14);
            pdf.text(`Durablement efficace pour Madagascar`, 10, 30);

            // Sous-titre mois en noir
            pdf.setTextColor(0, 0, 0);
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(12);
            pdf.text(`Rapport de livraison Matériels IT - ${monthName} - ${year}`, 10, 40);

            const imgWidth = 190;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            let heightLeft = imgHeight;

            let position = 50; // Décalé plus bas pour laisser de l'espace à l'en-tête

            pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft >= 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            pdf.save(`livraisons_Matériels_IT-${monthName}-${year}.pdf`);
            setIsExporting(false);
        });
    };




    if (userLoading || affectationsLoading) {
        return <Loader2 className="h-8 w-8 animate-spin text-[#4B8B32]" />;
    }

    return (
        <div className="flex flex-col min-h-screen bg-gray-50">
            <Navbar />
            <div className="flex flex-1">
                <Sidebar className="sticky" />
                <main className="flex-1 p-6 mt-20">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="max-w-7xl mx-auto space-y-8"
                    >
                        {/* Indicateur de chargement */}
                        {isExporting && (
                            <div className="flex items-center justify-center p-4">
                                <Loader2 className="h-8 w-8 animate-spin text-[#4B8B32]" />
                                <span className="ml-2 text-lg">Exportation en cours...</span>
                            </div>
                        )}
                        <div className="flex items-center justify-between mb-6">
                            <h1 className="text-2xl font-bold text-gray-900">
                                Tableau de bord d'Inventaire
                            </h1>
                            <button
                                onClick={() => setShowDetails(!showDetails)}
                                className="bg-[#4B8B32] text-white px-4 py-2 rounded hover:bg-[#3a6d27] transition-colors"
                            >
                                {showDetails ? 'Voir Statistique' : 'Faire l\'Inventaire'}
                            </button>
                        </div>

                        <AnimatePresence initial={false} mode="wait" custom={showDetails ? 1 : -1}>
                            {!showDetails ? (
                                <motion.div
                                    key="dashboard"
                                    custom={-1}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={slideTransition}
                                    className="space-y-6"
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                        <StatCard title="Total matériels" value={stats.total} isBlack />
                                        <StatCard title="Matériels en Stock" value={stats.enStock} />
                                        <StatCard title="Matériels Attribués" value={stats.attribue} isYellow />
                                        <StatCard title="Matériels au Dépôt" value={stats.horsService} isRed />
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        <Card className="p-6">
                                            <CardHeader>
                                                <CardTitle className="text-[#4B8B32]">Statut des matériels</CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                <ResponsiveContainer width="100%" height={300}>
                                                    <PieChart>
                                                        <Pie
                                                            data={pieData}
                                                            innerRadius={60}
                                                            outerRadius={80}
                                                            paddingAngle={5}
                                                            dataKey="value"
                                                        >
                                                            {pieData.map((entry, index) => (
                                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                                            ))}
                                                        </Pie>
                                                        <Tooltip
                                                            content={({ active, payload }) => {
                                                                if (active && payload && payload.length) {
                                                                    return (
                                                                        <div className="bg-white p-2 shadow-lg rounded border">
                                                                            <p className="font-semibold" style={{ color: payload[0].payload.color }}>
                                                                                {payload[0].name}
                                                                            </p>
                                                                            <p className="text-gray-600">
                                                                                {payload[0].value} unités
                                                                            </p>
                                                                        </div>
                                                                    );
                                                                }
                                                                return null;
                                                            }}
                                                        />
                                                        <Legend
                                                            formatter={(value, entry) => (
                                                                <span style={{ color: entry.payload.color, fontWeight: 500 }}>
                                                                    {value}
                                                                </span>
                                                            )}
                                                        />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </CardContent>
                                        </Card>

                                        <Card className="p-6">
                                            <CardHeader>
                                                <CardTitle className="text-[#4B8B32]">Statistiques des détenteurs</CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                <ResponsiveContainer width="100%" height={300}>
                                                    <BarChart data={barData}>
                                                        <XAxis dataKey="name" />
                                                        <YAxis />
                                                        <Tooltip content={<CustomTooltip />} />
                                                        <Legend />
                                                        <Bar dataKey="value" fill="#b4ceb3" />
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </CardContent>
                                        </Card>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="details"
                                    custom={1}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={slideTransition}
                                >
                                    <Card className="overflow-hidden rounded-3xl">
                                        <Tabs defaultValue="apercu" className="w-full">
                                            <TabsList className="h-8 rounded-t-3xl flex flex-wrap gap-2 bg-gray-100">
                                                <TabsTrigger
                                                    value="apercu"
                                                    className="flex-1 font-bold rounded-t-3xl data-[state=active]:bg-yellow-300 data-[state=active]:text-black uppercase"
                                                >
                                                    Historiques
                                                </TabsTrigger>
                                                <TabsTrigger
                                                    value="utilisateurs"
                                                    className="flex-1 font-bold rounded-t-3xl data-[state=active]:bg-yellow-300 data-[state=active]:text-black uppercase"
                                                >
                                                    Détenteurs
                                                </TabsTrigger>
                                                <TabsTrigger
                                                    value="rapports"
                                                    className="flex-1 font-bold rounded-t-3xl data-[state=active]:bg-yellow-300 data-[state=active]:text-black uppercase"
                                                >
                                                    Matériels
                                                </TabsTrigger>
                                            </TabsList>

                                            <TabsContent value="apercu">
                                                <Card className="rounded-lg">
                                                    <CardHeader className="flex justify-between mb-4">
                                                        <CardTitle className="text-black">Livraisons</CardTitle>
                                                    </CardHeader>

                                                    <CardContent>
                                                        <div className="max-h-[400px] overflow-y-auto">
                                                            <div className="flex justify-between items-center p-2 mb-4">
                                                                <div className="flex items-center">
                                                                    <p className="flex font-bold mr-8">Selectionner le mois :</p>
                                                                    <MonthSelector onMonthChange={handleMonthChange} />
                                                                </div>

                                                                <button
                                                                    onClick={exportPDF}
                                                                    className="flex bg-[#4B8B32] text-white p-2 rounded hover:bg-[#3a6d27] flex items-center"
                                                                >

                                                                    <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
                                                                    Exporter PDF
                                                                </button>
                                                            </div>
                                                            <table id="livraisons-table" className="min-w-full divide-y divide-gray-200">
                                                                <thead className="top-0 sticky z-10 bg-[#4B8B32]">
                                                                    <tr>
                                                                        <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Date</th>
                                                                        <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Groupe</th>
                                                                        <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Quantité</th>
                                                                        <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Marque</th>
                                                                        <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Modèle</th>
                                                                        <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Destination</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody className="bg-white divide-y divide-gray-200">
                                                                    {livraisonTriees.map((order) => (
                                                                        <motion.tr
                                                                            key={order.id}
                                                                            initial={{ opacity: 0, y: 20 }}
                                                                            animate={{ opacity: 1, y: 0 }}
                                                                            transition={{ delay: order * 0.1 }}
                                                                            className="hover:bg-gray-50"
                                                                        >
                                                                            <td className="px-6 py-4 whitespace-nowrap font-bold text-sm text-gray-900">
                                                                                {order.DateLivraison ? new Date(order.DateLivraison).toLocaleDateString() : 'N/A'}
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{order.IDCom?.Groupe.NomGrp || 'N/A'}</td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{order.QuantiteLivre || '0'}</td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{order.Marque || 'N/A'}</td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{order.Modele || 'N/A'}</td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{order.Destinataire?.nom || 'N/A'}</td>
                                                                        </motion.tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>

                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            </TabsContent>

                                            <TabsContent value="utilisateurs">
                                                <Card className="rounded-lg">
                                                    <CardHeader>
                                                        <CardTitle className="text-black">Détenteur et matériels affectés</CardTitle>
                                                    </CardHeader>
                                                    <CardContent>
                                                            <div className="max-h-[400px] overflow-y-auto">
                                                                <table className="min-w-full divide-y divide-gray-200">
                                                                    <thead className="top-0 sticky z-10 bg-[#4B8B32]">
                                                                        <tr>
                                                                            <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Détenteur</th>
                                                                            <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Nombre de matériels affectés</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody className="bg-white divide-y divide-gray-200">
                                                                        {materialCounts.map((user) => {
                                                                            const userMaterials = affectations.filter(aff => aff.IDUser.idUser === user.id);

                                                                            return (
                                                                                <tr
                                                                                    key={user.name}
                                                                                    onClick={() => {
                                                                                        console.log(user);
                                                                                        setSelectedUser(user);
                                                                                        setIsModalOpen(true);
                                                                                    }}
                                                                                    className="cursor-pointer hover:bg-gray-100 transition duration-150 ease-in-out"
                                                                                >
                                                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.name}</td>
                                                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 flex items-center">
                                                                                        <Monitor className="h-5 w-5 mr-2 text-gray-500" />
                                                                                        <p className="font-semibold">{user.count}</p>
                                                                                    </td>
                                                                                </tr>
                                                                            );
                                                                        })}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                    </CardContent>
                                                </Card>
                                                {/* Modal pour afficher les détails des matériels */}
                                                <Modal
                                                    isOpen={isModalOpen}
                                                    onClose={() => setIsModalOpen(false)}
                                                    user={selectedUser}
                                                    materials={affectations.filter(aff => aff.IDUser.idUser === selectedUser?.id)} // Filtrer les matériels pour le détenteur sélectionné
                                                />
                                            </TabsContent>

                                            <TabsContent value="rapports">
                                                <div className="p-6">

                                                    <Card>
                                                        <CardHeader className="flex flex-row items-center justify-between">
                                                            <CardTitle className="text-[#4B8B32]">Inventaire des matériels</CardTitle>
                                                            <ExportButtons
                                                                materials={materials}
                                                                stats={stats}
                                                                logo={logoPath}
                                                            />
                                                        </CardHeader>
                                                        <CardContent>
                                                            <div className="max-h-[400px] overflow-y-auto">
                                                                <table className="min-w-full divide-y divide-gray-200">
                                                                    <thead className="top-0 sticky z-10 bg-[#4B8B32]">
                                                                        <tr>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Groupe</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Marque</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Modèle</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">N° Série</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">IMEI1</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">IMEI2</th>

                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Detanteur</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Departement</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Localisation</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Date Achat</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Date de transmission</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">État</th>
                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Statut</th>

                                                                            <th className="px-4 py-2 text-left text-xs font-bold text-white">Prix Achat</th>

                                                                        </tr>
                                                                    </thead>
                                                                    <tbody className="bg-white divide-y divide-gray-200">
                                                                        {/* {materials.map((material, index) => ( */}
                                                                        {materials.map((material) => (
                                                                            <motion.tr key={material.id} initial={{ opacity: 0, y: 20 }}
                                                                                animate={{ opacity: 1, y: 0 }}
                                                                                transition={{ delay: material * 0.1 }}
                                                                                className="hover:bg-gray-50">
                                                                                <td className="px-4 py-2 text-sm">{material.idGrp?.NomGrp}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.marque}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.modele}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.numeroSerie}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.IMEI1}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.IMEI2}</td>

                                                                                <td className="px-4 py-2 text-sm">{material.affectations?.edges.slice(-1)[0]?.node?.IDUser?.nom}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.affectations?.edges.slice(-1)[0]?.node?.IDUser?.idDep?.NomDep}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.localisation}</td>

                                                                                <td className="px-4 py-2 text-sm">{material.dateAchat ? new Date(material.dateAchat).toLocaleDateString() : 'N/A'}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.affectations?.edges.slice(-1)[0]?.node?.DateAff || ''}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.etat}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.status}</td>
                                                                                <td className="px-4 py-2 text-sm">{material.prixAchat || 'N/A'}</td>
                                                                            </motion.tr>
                                                                        ))}
                                                                    </tbody>
                                                                </table>

                                                            </div>
                                                        </CardContent>
                                                    </Card>
                                                </div>
                                            </TabsContent>
                                        </Tabs>
                                    </Card>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </main>
            </div>
        </div>
    );
};

export default Administration;



