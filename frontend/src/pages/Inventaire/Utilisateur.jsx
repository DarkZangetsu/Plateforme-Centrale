import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/InventaireSidebar";
import { useTable, useSortBy } from 'react-table';
import { ArrowPathIcon, MagnifyingGlassIcon, ChevronUpIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { useQuery, gql } from '@apollo/client';
import { Users } from "lucide-react";
import ReactPaginate from 'react-paginate';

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

const Utilisateur = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(0);
    const [userType, setUserType] = useState(''); // État pour le type d'utilisateur
    const utilisateurPerPage = 6;

    const { loading, error, data, refetch } = useQuery(GET_UTILISATEUR);

    const tableData = useMemo(() => {
        if (!data?.allUtilisateurs?.edges) return [];
        return data.allUtilisateurs.edges.map(({ node }) => ({
            id: node.matricule,
            nom: node.nom,
            poste: node.poste,
            email: node.email,
            dateEmbauche: new Date(node.dateEmbauche).toLocaleDateString('fr-FR'),
            departement: node.idDep?.NomDep,
            estStockIt: node.estStockIt,
            estPersonnel: node.estPersonnel,
            estBureau: node.estBureau,
        }));
    }, [data]);

    const filteredUtilisateurs = useMemo(() => {
        return tableData.filter(utilisateur => {
            const matchesSearch = utilisateur.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
                utilisateur.email.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesType = userType === '' ||
                (userType === 'estStockIt' && utilisateur.estStockIt) ||
                (userType === 'estPersonnel' && utilisateur.estPersonnel) ||
                (userType === 'estBureau' && utilisateur.estBureau);

            return matchesSearch && matchesType;
        });
    }, [tableData, searchTerm, userType]);

    const {
        currentUtilisateurs,
        totalPages
    } = useMemo(() => {
        const indexOfLastUtilisateur = (currentPage + 1) * utilisateurPerPage;
        const indexOfFirstUtilisateur = currentPage * utilisateurPerPage;
        return {
            currentUtilisateurs: filteredUtilisateurs.slice(indexOfFirstUtilisateur, indexOfLastUtilisateur),
            totalPages: Math.ceil(filteredUtilisateurs.length / utilisateurPerPage)
        };
    }, [filteredUtilisateurs, currentPage, utilisateurPerPage]);

    const columns = useMemo(
        () => [
            { Header: 'Matricule', accessor: 'id' },
            { Header: 'Nom et PRÉNOM', accessor: 'nom' },
            { Header: 'Poste', accessor: 'poste' },
            { Header: 'Email', accessor: 'email' },
            { Header: 'Département', accessor: 'departement' }
        ],
        []
    );

    const tableInstance = useTable(
        {
            columns,
            data: currentUtilisateurs,
            initialState: { pageSize: utilisateurPerPage }
        },
        useSortBy
    );

    const {
        getTableProps,
        getTableBodyProps,
        headerGroups,
        rows,
        prepareRow,
    } = tableInstance;

    const handlePageChange = ({ selected }) => {
        setCurrentPage(selected);
    };

    const resetFilters = () => {
        setSearchTerm('');
        setCurrentPage(0);
        setUserType('');
        refetch();
    };

    const EmptyState = () => (
        <div className="flex flex-col items-center justify-center py-12 ">
            <Users className="w-16 h-16 text-[#4B8B32] mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun utilisateur trouvé
            </h3>
            <p className="text-sm text-gray-500 text-center max-w-sm">
                Il n'y a actuellement aucun utilisateur dans la base de données.
            </p>
        </div>
    );

    return (
        <div className="flex flex-col min-h-screen bg-gray-50">
            <Navbar />
            <div className="flex flex-1 min-h-screen overflow-hidden">
                <Sidebar />
                <div className="mt-20 flex-1 overflow-auto p-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="bg-white rounded-xl shadow-lg p-6 mx-auto"
                    >
                        <h1 className="text-xl font-bold text-gray-800 mb-6">Liste des Utilisateurs</h1>
                        <div className="mb-6 flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0">
                            <div className="relative w-full sm:w-64">
                                <input
                                    type="text"
                                    placeholder="Rechercher..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                />
                                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                            </div>

                            <div className="flex space-x-4">
                                <button
                                    onClick={resetFilters}
                                    className="bg-gray-200 text-gray-600 p-2 rounded hover:bg-gray-300 flex items-center"
                                >
                                    <ArrowPathIcon className="h-5 w-5 mr-2" />
                                    Réinitialiser
                                </button>
                            </div>
                        </div>

                        {/* Boutons pour filtrer par type d'utilisateur */}
                        <div className="flex justify-center space-x-4 mb-2 border-b">
                            <button
                                onClick={() => setUserType('')}
                                className={`px-4 py-2 font-medium ${userType === ''
                                        ? 'text-[#4B8B32] border-b-2 border-[#4B8B32]'
                                        : 'text-gray-500'
                                    }`}
                            >
                                Tous
                            </button>
                            <button
                                onClick={() => setUserType('estStockIt')}
                                className={`px-4 py-2 font-medium ${userType === 'estStockIt'
                                        ? 'text-[#4B8B32] border-b-2 border-[#4B8B32]'
                                        : 'text-gray-500'
                                    }`}
                            >
                                Stock IT
                            </button>
                            <button
                                onClick={() => setUserType('estPersonnel')}
                                className={`px-4 py-2 font-medium ${userType === 'estPersonnel'
                                        ? 'text-[#4B8B32] border-b-2 border-[#4B8B32]'
                                        : 'text-gray-500'
                                    }`}
                            >
                                Personnel
                            </button>
                            <button
                                onClick={() => setUserType('estBureau')}
                                className={`px-4 py-2 font-medium ${userType === 'estBureau'
                                        ? 'text-[#4B8B32] border-b-2 border-[#4B8B32]'
                                        : 'text-gray-500'
                                    }`}
                            >
                                Bureau
                            </button>
                        </div>

                        {/* États de chargement, erreur et données vides */ }
    {
        loading ? (
            <div className="flex justify-center items-center h-32">
                                    <ArrowPathIcon className="h-8 w-8 text-[#4B8B32] animate-spin" />
            </div>
        ) : error ? (
            <div className="text-red-500 text-center p-4">
                Une erreur est survenue lors du chargement des données
                <div className="flex flex-col items-center justify-center py-12 ">
                    <Users className="w-16 h-16 text-[#4B8B32] mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        Aucun détenteur trouvé
                    </h3>
                </div>
                
            </div>
            
        ) : filteredUtilisateurs.length === 0 ? (
            <div className="bg-white rounded-lg shadow">
                <EmptyState />
            </div>
        ) : (
            // Tableau des données
            <div className="overflow-x-auto bg-white rounded-lg shadow">
                <table {...getTableProps()} className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-[#4B8B32] sticky top-0 z-10">
                        {headerGroups.map(headerGroup => (
                            <tr {...headerGroup.getHeaderGroupProps()}>
                                {headerGroup.headers.map(column => (
                                    <th
                                        {...column.getHeaderProps(column.getSortByToggleProps())}
                                        className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider"
                                    >
                                        {column.render('Header')}
                                        <span>
                                            {column.isSorted
                                                ? column.isSortedDesc
                                                    ? <ChevronDownIcon className="h-4 w-4 inline" />
                                                    : <ChevronUpIcon className="h-4 w-4 inline" />
                                                : ''}
                                        </span>
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                    <tbody {...getTableBodyProps()} className="bg-white divide-y divide-gray-200">
                        {rows.map(row => {
                            prepareRow(row);
                            return (
                                <tr {...row.getRowProps()}>
                                    {row.cells.map(cell => (
                                        <td {...cell.getCellProps()} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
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
                        {filteredUtilisateurs.length > 0 && (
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
                        )}
                    </motion.div >
                </div >
            </div >
        </div >
    );
};

export default Utilisateur;