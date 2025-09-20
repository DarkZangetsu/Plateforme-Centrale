/* eslint-disable react/jsx-key */
import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/AdminSidebar";
import { useTable, useSortBy } from 'react-table';
import { ArrowPathIcon, MagnifyingGlassIcon, ChevronUpIcon, ChevronDownIcon,DocumentArrowDownIcon } from "@heroicons/react/24/outline";
import { useQuery, gql } from '@apollo/client';
import { Upload, Users } from 'lucide-react';
import ReactPaginate from 'react-paginate';
import ImportPersonnel from "../../components/ImportPersonnel";

// Définition de la requête GraphQL
const GET_PERSONNEL = gql`
  query GetPersonnel {
    allUtilisateurs(estPersonnel: true) {
      edges {
        node {
          email
          id
          lieu
          matricule
          nom
          poste
          numeroFlotte
          dateEmbauche
          idDep {
            NomDep
          }
        }
      }
    }
  }
`;

const Personnel = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(0);
    const PersonnelPerPage = 7;

    const { loading, error, data, refetch } = useQuery(GET_PERSONNEL);

    // Composant pour l'état vide
    const EmptyState = () => (
        <div className="flex flex-col items-center justify-center py-12 ">
            <Users className="w-16 h-16 text-[#4B8B32] mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun personnel trouvé
            </h3>
            <p className="text-sm text-gray-500 text-center max-w-sm">
                Il n'y a actuellement aucun personnel dans la base de données. Vous pouvez en ajouter en utilisant le bouton d'import ci-dessus.
            </p>
        </div>
    );

    // Transformation des données pour le tableau
    const tableData = useMemo(() => {
        if (!data?.allUtilisateurs?.edges) return [];
        return data.allUtilisateurs.edges.map(({ node }) => ({
            id: node.matricule,
            nom: node.nom,
            poste: node.poste,
            lieu: node.lieu,
            numeroFlotte: node.numeroFlotte,
            email: node.email,
            dateEmbauche: new Date(node.dateEmbauche).toLocaleDateString('fr-FR'),
            departement: node.idDep?.NomDep
        }));
    }, [data]);

    // Filtrage des données
    const filteredPersonnels = useMemo(() => {
        return tableData.filter(personnel =>
            personnel.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
            personnel.email.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [tableData, searchTerm]);

    // Calculs pour la pagination
    const {
        currentPersonnels,
        totalPages
    } = useMemo(() => {
        const indexOfLastPersonnel = (currentPage + 1) * PersonnelPerPage;
        const indexOfFirstPersonnel = currentPage * PersonnelPerPage;
        return {
            currentPersonnels: filteredPersonnels.slice(indexOfFirstPersonnel, indexOfLastPersonnel),
            totalPages: Math.ceil(filteredPersonnels.length / PersonnelPerPage)
        };
    }, [filteredPersonnels, currentPage, PersonnelPerPage]);

    // Définition des colonnes
    const columns = useMemo(
        () => [
            { Header: 'Matricule', accessor: 'id' },
            { Header: 'Nom et PRÉNOM', accessor: 'nom' },
            { Header: 'Poste', accessor: 'poste' },
            { Header: 'Lieu de Travail', accessor: 'lieu' },
            { Header: 'Département', accessor: 'departement' },
            { Header: 'Numero Flotte', accessor: 'numeroFlotte' },
            { Header: 'Email', accessor: 'email' },
            { Header: 'Date d\'embauche', accessor: 'dateEmbauche' }
        ],
        []
    );

    // Configuration du tableau
    const tableInstance = useTable(
        {
            columns,
            data: currentPersonnels,
            initialState: { pageSize: PersonnelPerPage }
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

    // Gestionnaires d'événements
    const handlePageChange = ({ selected }) => {
        setCurrentPage(selected);
    };

    const resetFilters = () => {
        setSearchTerm('');
        setCurrentPage(0);
        refetch();
    };

    const [isImportModalOpen, setIsImportModalOpen] = useState(false);

    const handleImportComplete = () => {
        setIsImportModalOpen(false);
        refetch();
    };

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
                        <h1 className="text-xl font-bold text-gray-800 mb-6">Liste des Personnels</h1>

                        {/* Barre d'outils */}
                        <div className="mb-6 flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0">
                            {/* Barre de recherche */}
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

                            {/* Boutons d'action */}
                            <div className="flex space-x-4">
                                <button
                                    onClick={resetFilters}
                                    className="bg-gray-200 text-gray-600 p-2 rounded hover:bg-gray-300 flex items-center"
                                >
                                    <ArrowPathIcon className="h-5 w-5 mr-2" />
                                    Réinitialiser
                                </button>

                                <button
                                    onClick={() => setIsImportModalOpen(true)}
                                    className="flex items-center bg-[#4B8B32] text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                                >
                                    <DocumentArrowDownIcon className="w-5 h-5 mr-2" />
                                    Importer des Personnels
                                </button>
                            </div>
                        </div>

                        {/* États de chargement, erreur et données vides */}
                        {loading ? (
                            <div className="flex justify-center items-center h-32">
                                <ArrowPathIcon className="h-8 w-8 text-green-500 animate-spin" />
                            </div>
                        ) : error ? (
                            <div className="text-red-500 text-center p-4">
                                Une erreur est survenue lors du chargement des données
                            </div>
                        ) : filteredPersonnels.length === 0 ? (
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
                                                        <div className="flex items-center space-x-1">
                                                            <span>{column.render('Header')}</span>
                                                            <span>
                                                                {column.isSorted ? (
                                                                    column.isSortedDesc ? (
                                                                        <ChevronDownIcon className="h-4 w-4" />
                                                                    ) : (
                                                                        <ChevronUpIcon className="h-4 w-4" />
                                                                    )
                                                                ) : (
                                                                    <ChevronUpIcon className="h-4 w-4 opacity-0" />
                                                                )}
                                                            </span>
                                                        </div>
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
                                                        <td {...cell.getCellProps()} className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                            {cell.column.id === 'email' ? (
                                                                <a href={`mailto:${cell.value}`} className="text-green-600 hover:text-green-900">
                                                                    {cell.value}
                                                                </a>
                                                            ) : (
                                                                cell.value
                                                            )}
                                                        </td>
                                                    ))}
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Pagination */}
                        {filteredPersonnels.length > 0 && (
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
                        )}
                    </motion.div>

                    {/* Modal d'import */}
                    <ImportPersonnel
                        isModalOpen={isImportModalOpen}
                        onClose={() => setIsImportModalOpen(false)}
                        onImportComplete={handleImportComplete}
                    />
                </div>
            </div>
        </div>
    );
};

export default Personnel;