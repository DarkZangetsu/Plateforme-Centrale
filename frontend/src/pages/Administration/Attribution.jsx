import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/AdminSidebar";
import { useTable } from 'react-table';
import { useQuery, gql, useMutation, from } from '@apollo/client';
import ReactPaginate from 'react-paginate';
import { ArrowPathIcon, PencilIcon, TrashIcon, PlusIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import { BarChart, Monitor, BriefcaseIcon } from 'lucide-react';
import { ClipLoader } from 'react-spinners';
import { toast } from 'react-toastify';
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MdError } from 'react-icons/md';


// ** Mise en stock selection multiple glisser deposer ***

// GraphQL Queries and Mutations
const GET_AFFECTATIONS = gql`
  query MyQuery {
    allAffectations  {
      edges {
        node {
          DateAff
          DateRetour
          IDAff
          Description
          IDUser  {
            id
            nom
            poste
            idDep {
              NomDep
            }
            lieu
          }
          Materiel {
            id
            modele
            marque
            idGrp {
              NomGrp
            }
            etat
            IMEI1
            IMEI2
            numeroSerie
          }
          etatAvantAffectation
          commentaireRetour
          stockRetour {
            nom
           }
        }
      }
    }
  }
`;

const GET_DETENTEURS = gql`
  query GetPersonnel {
    utilisateursPersonnelBureau {
      nom
      id
      matricule
      idDep {
        NomDep
      }
    }
  }
`;

const GET_STOCK = gql`
  query stockList {
    stockList {
        id
        nom
        lieu
        idDep {
        NomDep
        }
    }
  }
`;

const GET_ALL_MATERIELS = gql`
  query GetMateriels {
    allMateriels {
      edges {
        node {
          idGrp {
            NomGrp
          }
          marque
          modele
          id
          numeroSerie
        }
      }
    }
  }
`;

const ADD_AFFECTATION = gql`
  mutation AddAffectation($input: AffectationInput!) {
    createAffectation(input: $input) {
      success
      errors
      affectation {
        DateAff
        Description
        IDAff
        etatAvantAffectation
        Materiel {
          marque
          modele
          idGrp {
            NomGrp
          }
        }
        IDUser {
          idDep {
            NomDep
          }
          nom
        }
      }
    }
  }
`;

const RETOUR_AFFECTATION = gql`
  mutation ReturnAffectation($input: ReturnAffectationInput!) {
    returnAffectation(input: $input) {
      success
      affectation {
        IDAff
        Description
        DateRetour
        DateAff
        commentaireRetour
        IDUser {
          idUser
          nom
        }
        Materiel {
          id
          marque
          modele
          idGrp {
            NomGrp
          }
        }
      }
      errors
    }
  }
`;


const DELETE_AFFECTATION = gql`
    mutation DeleteAffectation($id: ID!) {
        deleteAffectation(id: $id) {
            success
        }
    }
`;

const Attribution = () => {
    const { loading, error, data, refetch } = useQuery(GET_AFFECTATIONS);
    const { data: detenteursData } = useQuery(GET_DETENTEURS);
    const { data: stocksData } = useQuery(GET_STOCK);
    const { data: materielsData } = useQuery(GET_ALL_MATERIELS);
    const [currentPage, setCurrentPage] = useState(0);
    const [itemsPerPage, setItemsPerPage] = useState(9);
    const [addAffectation] = useMutation(ADD_AFFECTATION);
    const [retourAffectation] = useMutation(RETOUR_AFFECTATION);
    const [activeTab, setActiveTab] = useState('hardware');
    const [returnStatus, setReturnStatus] = useState('current');
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [showReturnFields, setShowReturnFields] = useState(false);
    const [editItem, setEditItem] = useState(null);
    const [newEntry, setNewEntry] = useState({
        idMat: '',
        numeroSerieAffectation: '',
        imei1Affectation: '',
        imei2Affectation: '',
        idUser: '',
        Description: '',
        dateRetour: '',
        dateAff: '',
        etat: '',
        commentaireRetour: '',
        stockRetour: '',
    });
    const [isReturnStockModalOpen, setIsReturnStockModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        IDAff: '',
        dateRetour: '',
        stockRetour: '',
        commentaireRetour: ''
    });

    const detenteurList = useMemo(() => {
        return detenteursData?.utilisateursPersonnelBureau?.map((detenteur) => ({
            nom: detenteur.nom,
            id: detenteur.id,
            matricule: detenteur?.matricule ?? '',
            NomDep: detenteur?.idDep?.NomDep ?? '',
        })) ?? [];
    }, [detenteursData]);

    const stockList = useMemo(() => {
        return stocksData?.stockList?.map((stock) => ({
            nom: stock.nom,
            id: stock.id,
            NomDep: stock?.idDep?.NomDep ?? '',
        })) ?? [];
    }, [stocksData]);


    const materielList = useMemo(() => {
        if (!materielsData || !materielsData.allMateriels) return [];

        return materielsData.allMateriels.edges.map(({ node }) => ({
            id: node.id,
            NomGrp: node.idGrp?.NomGrp ?? 'Inconnu',
            marque: node.marque,
            modele: node.modele,
            numeroSerie: node.numeroSerie ?? 'Inconnu',
        }));
    }, [materielsData]);

    const initialData = useMemo(() => {
        return data?.allAffectations.edges.map(({ node }) => ({
            id: node.IDAff,
            idMat: node.Materiel.id,
            groupe: node.Materiel.idGrp.NomGrp,
            marque: node.Materiel.marque,
            modele: node.Materiel.modele,
            numeroSerie: node.Materiel.numeroSerie,
            IMEI1: node.Materiel.IMEI1,
            IMEI2: node.Materiel.IMEI2,
            idUser: node.IDUser.id,
            nom: node.stockRetour ? node.stockRetour.nom : node.IDUser.nom,
            poste: node.stockRetour ? null : node.IDUser.poste,
            departement: node.IDUser.idDep.NomDep,
            site: node.IDUser.lieu,
            description: node.Description,
            dateAttribution: node.DateAff,
            dateRetour: node.DateRetour || 'En cours',
            status: node.etatAvantAffectation,
            etatRetour: node.commentaireRetour,
            type: node.Materiel.IMEI1 ? 'phone' : 'hardware',
            hasReturnDate: !!node.DateRetour,
            stockRetour: node.stockRetour?.nom,
        })) || [];
    }, [data]);

    const filteredData = useMemo(() => {
        return initialData.filter(item => {
            const matchesSearch = item.nom.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStartDate = startDate ? new Date(item.dateAttribution) >= new Date(startDate) : true;
            const matchesEndDate = endDate ? new Date(item.dateAttribution) <= new Date(endDate) : true;
            const matchesType = item.type === activeTab;
            const matchesReturnStatus = returnStatus === 'current' ? !item.hasReturnDate : item.hasReturnDate;
            return matchesSearch && matchesStartDate && matchesEndDate && matchesType && matchesReturnStatus;
        });
    }, [searchTerm, startDate, endDate, initialData, activeTab, returnStatus]);

    const paginatedData = filteredData.slice(currentPage * itemsPerPage, (currentPage + 1) * itemsPerPage);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);


    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deleteCommandeId, setDeleteCommandeId] = useState(null);

    const [deleteAffectation] = useMutation(DELETE_AFFECTATION, {
        onCompleted: (data) => {
            if (data.deleteAffectation.success) {
                console.log("Affectation supprimée avec succès");
                toast.success("Affectation supprimée avec succès");
                refetch();
                closeDeleteModal();
            }
        },
        onError: (error) => {
            console.error("Erreur lors de la suppression :", error);
            toast.error("Erreur lors de la suppression :", error);
        },
    });

    useEffect(() => {
        const fetchData = async () => {
            refetch();
        };
        fetchData();
    }, []);

    const openDeleteModal = (id) => {
        console.log("ID to delete:", id);
        setDeleteCommandeId(id);
        setIsDeleteModalOpen(true);
    };

    const closeDeleteModal = () => {
        setIsDeleteModalOpen(false);
        setDeleteCommandeId(null);
    };

    const handleDelete = async () => {
        if (deleteCommandeId) {
            await deleteAffectation({ variables: { id: deleteCommandeId } });
        }
    };

    const columns = useMemo(() => [
        { Header: 'ID', accessor: 'id' },
        { Header: 'Groupe', accessor: 'groupe' },
        { Header: 'Marque', accessor: 'marque' },
        { Header: 'Modele', accessor: 'modele' },
        { Header: 'Numero de serie', accessor: 'numeroSerie' },
        ...(activeTab === 'phone' ? [
            { Header: 'IMEI1', accessor: 'IMEI1' },
            { Header: 'IMEI2', accessor: 'IMEI2' },
        ] : []),
        { Header: 'Description', accessor: 'description' },
        { Header: 'Détenteur', accessor: 'nom' },
        { Header: 'Poste', accessor: 'poste' },
        { Header: 'Département', accessor: 'departement' },
        { Header: 'Site', accessor: 'site' },
        { Header: 'Date d\'attribution', accessor: 'dateAttribution' },
        { Header: 'Statut/Avant', accessor: 'status' },
        { Header: 'Date de retour', accessor: 'dateRetour' },
        { Header: 'Statut/Apres', accessor: 'etatRetour' },
        {
            Header: 'Actions',
            accessor: 'actions',
            sticky: 'right',
            Cell: ({ row }) => (
                <div className="flex space-x-2">
                    <button onClick={() => handleEdit(row.original)} className="p-2 rounded-full text-yellow-700 hover:bg-yellow-100 transition-colors duration-200">
                        <ArrowPathIcon className="h-5 w-5" />
                    </button>
                    <button onClick={() => handleEdit(row.original)} className="p-2 rounded-full text-[#4B8B32] hover:bg-blue-100 transition-colors duration-200">
                        <PencilIcon className="h-5 w-5" />
                    </button>
                    <button onClick={() => {
                        console.log("Opening delete modal for ID:", row.original.id); 
                        openDeleteModal(row.original.id);
                    }} className="p-2 rounded-full text-red-600 hover:bg-red-100 transition-colors duration-200">
                        <TrashIcon className="h-5 w-5" />
                    </button>
                </div>
            ),
        },
    ], [activeTab]);

    const {
        getTableProps,
        getTableBodyProps,
        headerGroups,
        rows,
        prepareRow,
    } = useTable({ columns, data: paginatedData });

    const handlePageChange = (selectedPage) => {
        setCurrentPage(selectedPage.selected);

    };

    const handleReturn = async (entry) => {
        // Logique pour gérer le retour en stock
        // Vous pouvez appeler votre mutation ici
        await retourAffectation({
            variables: {
                input: {
                    IDAff: entry.id,
                    commentaireRetour: entry.commentaireRetour,
                    stockRetour: entry.stockRetour,
                    dateRetour: entry.dateRetour ? new Date(entry.dateRetour).toISOString() : null,
                }
            },
            refetchQueries: [{ query: GET_AFFECTATIONS }]
        });
        toast.success(`Retour en stock ajouté avec succès !`);
        setIsReturnStockModalOpen(false); // Fermer le modal après le retour
    };

    const handleAddOrUpdate = async () => {
        console.log(newEntry);
        try {
            if (editItem) {
                const decodedIdStock = atob(newEntry.stockRetour);
                const numericIdStock = parseInt(decodedIdStock.split(':')[1], 10);
                console.log(newEntry.id, numericIdStock, newEntry.commentaireRetour, newEntry.dateRetour);
                try {
                    const { item } = await retourAffectation({
                        variables: {
                            input: {
                                IDAff: newEntry.id,
                                commentaireRetour: newEntry.commentaireRetour,
                                stockRetour: numericIdStock,
                                dateRetour: newEntry.dateRetour,
                            }
                        },
                        refetchQueries: [{ query: GET_AFFECTATIONS }]
                    });
                    toast.success(`Retour en stock ajouté avec succès !`);
                } catch (error) {
                    console.error("Erreur lors de la mutation retourAffectation:", error);
                    if (error.networkError) {
                        toast.error("Erreur réseau:", error.networkError);
                    }
                    if (error.graphQLErrors) {
                        error.graphQLErrors.forEach(({ message }) => {
                            toast.error("Erreur GraphQL:", message);
                        });
                    }
                }
            } else {
                // Add new affectation
                const decodedIdMateriel = atob(newEntry.idMat);
                const numericIdMateriel = parseInt(decodedIdMateriel.split(':')[1], 10);
                const decodedIdUser = atob(newEntry.idUser);
                const numericIdUser = parseInt(decodedIdUser.split(':')[1], 10);

                const { data } = await addAffectation({

                    variables: {
                        input: {
                            materielId: numericIdMateriel,
                            numeroSerieAffectation: newEntry.numeroSerieAffectation,
                            imei1Affectation: newEntry.imei1Affectation,
                            imei2Affectation: newEntry.imei2Affectation,
                            etatAvantAffectation: newEntry.etatAvantAffectation,
                            description: newEntry.description,
                            idUser: numericIdUser,
                            dateAff: new Date(newEntry.dateAff).toISOString().split('T')[0], // Convertir en Date
                            dateRetour: newEntry.DateRetour ? new Date(newEntry.DateRetour).toISOString().split('T')[0] : null, // Convertir en Date optionnel
                        }
                    },
                    refetchQueries: [{ query: GET_AFFECTATIONS }]
                });
                console.log(data);
                toast.success(`Transmission ajoutée avec succes !`)

            }
            resetForm();
            setIsModalOpen(false);
        } catch (error) {
            console.error(error);
            if (error.graphQLErrors && error.graphQLErrors.length > 0) {
                error.graphQLErrors.forEach((gqlError) => {
                    toast.error(`Erreur GraphQL: ${gqlError.message}`);
                });
            } else {
                toast.error(`Oups !: ${error.message}`);
            }
        }
    };

    const handleEdit = (item) => {
        setEditItem(item);
        setNewEntry({
            id: item.id,
            idMat: item.idMat,
            numeroSerieAffectation: item.numeroSerie,
            imei1Affectation: item.IMEI1,
            imei2Affectation: item.IMEI2,
            idUser: item.idUser,
            description: item.description,
            dateAff: item.dateAttribution,
            dateRetour: '', // Réinitialisez la date de retour
            commentaireRetour: '', // Réinitialisez le commentaire
            stockRetour: '', // Réinitialisez le stock de retour
        });
        setIsModalOpen(true);
    };


    const resetForm = () => {
        setNewEntry({
            idMat: '',
            numeroSerieAffectation: '',
            imei1Affectation: '',
            imei2Affectation: '',
            idUser: '',
            Description: '',
            dateRetour: '',
            dateAff: '',
        });
        setEditItem(null);
    };

    const resetFilters = () => {
        setSearchTerm('');
        setStartDate('');
        setEndDate('');
    };


    const EmptyState = () => (
        <div className="flex flex-col items-center justify-center py-12 ">
            <BriefcaseIcon className="w-16 h-16 text-[#4B8B32] mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucune transmission trouvé
            </h3>
        </div>
    );

    return (
        <div className="flex flex-col h-screen bg-gray-50">
            <Navbar />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar />
                <div className="mt-20 flex-1 overflow-auto p-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white rounded-xl shadow-lg p-6 mx-auto"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            {/* Return Status Tabs */}
                            <div className="flex space-x-4 mb-6">
                                <Button
                                    className={`px-6 py-2 rounded-t-3xl font-medium transition-colors ${returnStatus === 'current'
                                        ? 'bg-yellow-300 text-black'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    onClick={() => setReturnStatus('current')}
                                >
                                    Sortant du Stock
                                </Button>
                                <Button
                                    className={`px-6 py-2 rounded-t-3xl font-medium transition-colors ${returnStatus === 'returned'
                                        ? 'bg-yellow-300 text-black'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    onClick={() => setReturnStatus('returned')}
                                >
                                    Entrant en Stock
                                </Button>
                            </div>

                            {/* <div className="bg-yellow-300 flex space-x-4 mb-6">
                                            <p> ** Retour en stock : sélection multiple glisser deposer ***</p>
                                        </div> */}

                            <div className="flex space-x-4 mb-6">
                                <p className="flex p-2 items-center font-bold">Du</p>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="border p-2 rounded-lg"
                                />
                                <p className="flex p-2 items-center font-bold">Au</p>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="border p-2 rounded-lg"
                                />
                                <Button
                                    onClick={resetFilters}
                                    className="bg-gray-200 text-gray-600 p-2 rounded hover:bg-gray-300 flex items-center"
                                >
                                    <ArrowPathIcon className="h-5 w-5" />
                                </Button>
                                <Button
                                    onClick={() => setIsModalOpen(true)}
                                    className="bg-[#4B8B32] text-white p-2 rounded hover:bg-green-600 flex items-center"
                                >
                                    <PlusIcon className="h-5 w-5 mr-1" />
                                    Ajouter une transmission
                                </Button>
                            </div>
                        </div>


                        {/* Device Type Tabs */}
                        <div className="flex justify-center space-x-4 mb-6 border-b">
                            <button
                                className={`px-4 py-2 font-medium ${activeTab === 'hardware' ? 'text-[#4B8B32] border-b-2 border-[#4B8B32]' : 'text-gray-500'}`}
                                onClick={() => setActiveTab('hardware')}
                            >
                                Hardware
                            </button>
                            <button
                                className={`px-4 py-2 font-medium ${activeTab === 'phone' ? 'text-[#4B8B32] border-b-2 border-[#4B8B32]' : 'text-gray-500'}`}
                                onClick={() => setActiveTab('phone')}
                            >
                                Phone
                            </button>
                        </div>

                        {
                            loading ? (
                                <div className="flex justify-center items-center h-32">
                                    <ArrowPathIcon className="h-8 w-8 text-[#4B8B32] animate-spin" />
                                </div>
                            ) : error ? (
                                <div className="text-red-500 text-center p-4">
                                    Une erreur est survenue lors du chargement des données
                                    <div className="flex flex-col items-center justify-center py-12 ">
                                        <BriefcaseIcon className="w-16 h-16 text-[#4B8B32] mb-4" />
                                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                                            Aucune transmission trouvé
                                        </h3>
                                    </div>

                                </div>

                            ) : filteredData.length === 0 ? (
                                <div className="bg-white rounded-lg shadow">
                                    <EmptyState />
                                </div>
                            ) : (

                                <div className="overflow-x-auto bg-white rounded-lg shadow relative">
                                    <table {...getTableProps()} className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-[#4B8B32] sticky top-0 z-10">
                                            {headerGroups.map(headerGroup => (
                                                <tr {...headerGroup.getHeaderGroupProps()}>
                                                    {headerGroup.headers.map(column => (
                                                        <th
                                                            {...column.getHeaderProps()}
                                                            className={`px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider ${column.sticky === 'right' ? 'sticky right-0 bg-[#4B8B32] shadow-xl' : ''}`}
                                                        >
                                                            {column.render('Header')}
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
                                                                className={`px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 ${cell.column.sticky === 'right' ? 'sticky right-0 bg-white shadow-xl' : ''}`}
                                                            >
                                                                {cell.render('Cell')}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )
                        }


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

                    {isModalOpen && (
                        <AnimatePresence>
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 min-w-lg z-50 overflow-y-auto bg-black bg-opacity-40 backdrop-blur-sm">
                                <Card className="mt-12 w-full max-w-3xl mx-auto rounded-lg shadow-lg">
                                    <CardHeader className="bg-[#4B8B32] text-white rounded-t-lg">
                                        <h3 className="text-2xl font-bold text-center">
                                            {editItem ? "Retour en Stock" : "Ajouter Transmission"}
                                        </h3>
                                    </CardHeader>
                                    <CardContent className="p-6">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {/* Existing fields */}
                                            <div className="flex flex-col items-center">
                                                <label className="text-center font-bold text-gray-700">Matériel</label>
                                                <Select
                                                    value={newEntry.idMat}
                                                    onValueChange={(value) => {
                                                        const selectedMateriel = materielList.find(materiel => materiel.id === value);
                                                        if (selectedMateriel) {
                                                            setNewEntry({
                                                                ...newEntry,
                                                                idMat: value,
                                                                numeroSerieAffectation: selectedMateriel.numeroSerie // Remplir uniquement le numéro de série
                                                            });
                                                        } else {
                                                            setNewEntry({ ...newEntry, idMat: value, numeroSerieAffectation: '' }); // Réinitialiser si aucun matériel n'est trouvé
                                                        }
                                                    }}
                                                    placeholder="Sélectionner le matériel"
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Sélectionner le matériel" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {materielList.map((materiel) => (
                                                            <SelectItem key={materiel.id} value={materiel.id}>
                                                                {materiel.NomGrp} ({materiel.marque}, {materiel.modele}) - [{materiel.numeroSerie}]
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="flex flex-col items-center">
                                                <label className="text-center font-bold text-gray-700">Numéro de série</label>
                                                <Input
                                                    placeholder="Numéro de série"
                                                    value={newEntry.numeroSerieAffectation}
                                                    onChange={(e) => setNewEntry({ ...newEntry, numeroSerieAffectation: e.target.value })}
                                                />
                                            </div>

                                            <div className="flex flex-col items-center">
                                                <label className="text-center font-bold text-gray-700">IMEI 1 (PHONE)</label>
                                                <Input
                                                    // readOnly
                                                    placeholder="IMEI 1"
                                                    value={newEntry.imei1Affectation}
                                                    onChange={(e) => setNewEntry({ ...newEntry, imei1Affectation: e.target.value })}
                                                />
                                            </div>

                                            <div className="flex flex-col items-center">
                                                <label className="text-center font-bold text-gray-700">IMEI 2 (PHONE)</label>
                                                <Input
                                                    // readOnly
                                                    placeholder="IMEI 2"
                                                    value={newEntry.imei2Affectation}
                                                    onChange={(e) => setNewEntry({ ...newEntry, imei2Affectation: e.target.value })}
                                                />
                                            </div>

                                            <div className="flex flex-col md:col-span-2 items-center">
                                                <label className="text-center font-bold text-gray-700">Description</label>
                                                <Input
                                                    // readOnly
                                                    placeholder="Description"
                                                    value={newEntry.description}
                                                    onChange={(e) => setNewEntry({ ...newEntry, description: e.target.value })}
                                                    className="h-24"
                                                />
                                            </div>

                                            <div className="flex flex-col items-center">
                                                <label className="text-center font-bold text-gray-700">Détenteur</label>
                                                <Select
                                                    // disabled
                                                    value={newEntry.idUser}
                                                    onValueChange={(value) => setNewEntry({ ...newEntry, idUser: value })}
                                                    placeholder="Sélectionner le détenteur"
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Sélectionner le détenteur" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {detenteurList.map((detenteur) => (
                                                            <SelectItem key={detenteur.id} value={detenteur.id}>
                                                                {detenteur.nom}
                                                                {detenteur.NomDep ? (
                                                                    ` (${detenteur.NomDep})`
                                                                ) : (
                                                                    <span className="text-gray-500 italic">
                                                                        (Département non défini)
                                                                    </span>
                                                                )}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="flex flex-col items-center">
                                                <label className="text-center font-bold text-gray-700">Date de transmission</label>
                                                <Input
                                                    // readOnly
                                                    type="date"
                                                    value={newEntry.dateAff}
                                                    onChange={(e) => setNewEntry({ ...newEntry, dateAff: e.target.value })}
                                                />
                                            </div>

                                            {/* Return fields section - only visible in edit mode */}
                                            {editItem && (
                                                <div className="md:col-span-2 flex justify-center items-center space-x-3 mt-4">
                                                    <input
                                                        type="checkbox"
                                                        id="showReturn"
                                                        checked={showReturnFields}
                                                        onChange={(e) => setShowReturnFields(e.target.checked)}
                                                        className="w-4 h-4 rounded border-2 border-[#4B8B32] checked:bg-[#4B8B32] checked:hover:bg-[#4B8B32] cursor-pointer focus:ring-2 focus:ring-[#4B8B32] focus:ring-offset-2"
                                                        style={{ accentColor: '#4B8B32' }}
                                                    />
                                                    <label
                                                        htmlFor="showReturn"
                                                        className="font-bold text-[#4B8B32] cursor-pointer select-none text-lg"
                                                    >
                                                        Retour en Stock
                                                    </label>
                                                </div>
                                            )}

                                            <AnimatePresence>
                                                {editItem && showReturnFields && (
                                                    <motion.div
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: "auto", opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        transition={{ duration: 0.3 }}
                                                        className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-hidden px-10"
                                                    >
                                                        <div className="flex flex-col items-center w-full max-w-[400px] mx-auto">
                                                            <label className="text-center font-bold text-gray-700 text-sm mb-1">Date de retour</label>
                                                            <Input
                                                                type="date"
                                                                value={newEntry.dateRetour || ''}
                                                                onChange={(e) => setNewEntry({ ...newEntry, dateRetour: e.target.value })}
                                                                className="h-12 text-sm"
                                                            />
                                                        </div>

                                                        <div className="flex flex-col items-center w-full max-w-[400px] mx-auto">
                                                            <label className="text-center font-bold text-gray-700 text-sm mb-1">Stock retour</label>
                                                            <Select
                                                                value={newEntry.stockRetour}
                                                                onValueChange={(value) => setNewEntry({ ...newEntry, stockRetour: value })}
                                                                placeholder="Sélectionner le stock"
                                                            >
                                                                <SelectTrigger className="h-12 text-sm">
                                                                    <SelectValue placeholder="Sélectionner le stock" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    {stockList.map((stock) => (
                                                                        <SelectItem key={stock.id} value={stock.id} className="text-sm">
                                                                            {stock.nom}
                                                                            {stock.NomDep ? (
                                                                                ` (${stock.NomDep})`
                                                                            ) : (
                                                                                <span className="text-gray-500 italic">
                                                                                    (Département non défini)
                                                                                </span>
                                                                            )}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </div>

                                                        <div className="flex flex-col items-center">
                                                            <label htmlFor="etat" className="text-center font-bold text-gray-700">État</label>
                                                            <Select
                                                                name="etat"
                                                                value={newEntry.commentaireRetour}
                                                                onValueChange={(value) => setNewEntry({ ...newEntry, commentaireRetour: value })}
                                                            >
                                                                <SelectTrigger className="h-12 text-sm">
                                                                    <SelectValue placeholder="État" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectItem value="OPERATIONNEL">OPÉRATIONNEL</SelectItem>
                                                                    <SelectItem value="HORS_SERVICE">HORS_SERVICE</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </CardContent>
                                    <CardFooter className="flex justify-end space-x-4 mt-4">
                                        <Button
                                            variant="outline"
                                            onClick={() => {
                                                resetForm();
                                                setIsModalOpen(false);
                                                setShowReturnFields(false);
                                            }}
                                        >
                                            Annuler
                                        </Button>
                                        <Button onClick={handleAddOrUpdate} className="bg-[#4B8B32] hover:bg-green-600">
                                            {editItem ? "Retourner" : "Ajouter"}
                                        </Button>
                                    </CardFooter>
                                </Card>
                            </motion.div>
                        </AnimatePresence>
                    )}
                </div>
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
                                            Êtes-vous sûr de vouloir supprimer cette transmission ?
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
        </div>
    );
}

export default Attribution;