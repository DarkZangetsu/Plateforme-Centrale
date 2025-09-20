/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react/prop-types */
/* eslint-disable react/no-unescaped-entities */
import { useState, useMemo, useEffect } from 'react';
import { motion } from "framer-motion";
import { ArrowPathIcon, MagnifyingGlassIcon, ChevronUpIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { RefreshCw, EyeIcon, ServerCrash } from 'lucide-react';
import ReactPaginate from 'react-paginate';
import { useTable, useSortBy, useGlobalFilter } from 'react-table';
import AdminSidebar from "../../components/AdminSidebar";
import Navbar from "../../components/Navbar";
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import useGlpiApi from './useGlpiApi'

// Composant principal pour afficher les ordinateurs
export default function Ordinateurs() {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [computers, setComputers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedComputer, setSelectedComputer] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const computersPerPage = 7;

  // Utiliser le hook GLPI API
  const {
    error,
    initSession,
    killSession,
    getAllComputers,
    getComputerDetails,
    getMacAddress,
    getProcessorInfo,
    getMemoryInfo,
    getTotalDiskSpace
  } = useGlpiApi();

  // Charger les ordinateurs au chargement du composant
  useEffect(() => {
    const fetchComputers = async () => {
      try {
        setIsLoading(true);
        const sessionToken = await initSession();
        const computersData = await getAllComputers(sessionToken);

        // Traiter les données reçues
        if (computersData && Array.isArray(computersData)) {
          const enhancedComputersPromises = computersData.map(async (computer) => {
            if (computer.id) {
              try {
                const details = await getComputerDetails(computer.id, sessionToken);

                // Extraire les métadonnées supplémentaires
                const macAddress = getMacAddress(details);
                const processorInfo = getProcessorInfo(details);
                const { totalRam, memoryType } = getMemoryInfo(details);
                const totalDiskSpace = getTotalDiskSpace(details);

                return {
                  ...computer,
                  macAddress,
                  processorInfo,
                  totalRam,
                  memoryType,
                  totalDiskSpace,
                  details  // Stocker tous les détails pour affichage ultérieur
                };
              } catch (detailsError) {
                console.error(`Erreur lors de la récupération des détails pour l'ordinateur ${computer.id}:`, detailsError);
                return computer;
              }
            }
            return computer;
          });

          const enhancedComputers = await Promise.all(enhancedComputersPromises);
          setComputers(enhancedComputers);
        }

        await killSession(sessionToken);
      } catch (err) {
        console.error("Erreur lors du chargement des ordinateurs:", err);
        toast.error("Impossible de charger les ordinateurs");
      } finally {
        setIsLoading(false);
      }
    };

    fetchComputers();
  }, []);

  // Afficher les détails d'un ordinateur
  const handleViewDetails = async (computer) => {
    setSelectedComputer(computer);
    setIsDetailsModalOpen(true);
  };

  // Rafraîchir les données
  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const sessionToken = await initSession();
      const computersData = await getAllComputers(sessionToken);

      if (computersData && Array.isArray(computersData)) {
        const enhancedComputersPromises = computersData.map(async (computer) => {
          if (computer.id) {
            try {
              const details = await getComputerDetails(computer.id, sessionToken);

              const macAddress = getMacAddress(details);
              const processorInfo = getProcessorInfo(details);
              const { totalRam, memoryType } = getMemoryInfo(details);
              const totalDiskSpace = getTotalDiskSpace(details);

              return {
                ...computer,
                macAddress,
                processorInfo,
                totalRam,
                memoryType,
                totalDiskSpace,
                details
              };
            } catch (detailsError) {
              console.error(`Erreur lors de la récupération des détails pour l'ordinateur ${computer.id}:`, detailsError);
              return computer;
            }
          }
          return computer;
        });

        const enhancedComputers = await Promise.all(enhancedComputersPromises);
        setComputers(enhancedComputers);
        toast.success("Données actualisées avec succès");
      }

      await killSession(sessionToken);
    } catch (err) {
      console.error("Erreur lors de l'actualisation des ordinateurs:", err);
      toast.error("Impossible d'actualiser les ordinateurs");
    } finally {
      setIsLoading(false);
    }
  };

  // Filtrage des données
  const filteredComputers = useMemo(() => {
    return computers.filter(computer =>
      computer.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      computer.serial?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (computer.contact && computer.contact.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [computers, searchTerm]);

  // Pagination
  const {
    currentComputers,
    totalPages
  } = useMemo(() => {
    const indexOfLastComputer = (currentPage + 1) * computersPerPage;
    const indexOfFirstComputer = currentPage * computersPerPage;
    return {
      currentComputers: filteredComputers.slice(indexOfFirstComputer, indexOfLastComputer),
      totalPages: Math.ceil(filteredComputers.length / computersPerPage)
    };
  }, [filteredComputers, currentPage, computersPerPage]);

  // Définition des colonnes du tableau
  const columns = useMemo(
    () => [
      { Header: 'Nom', accessor: 'name' },
      { Header: 'Entité', accessor: 'entities_id' },
      { Header: 'Usager', accessor: 'contact' },
      { Header: 'Lieu', accessor: 'locations_id' },
      { Header: 'Adresse MAC', accessor: 'macAddress' },
      { Header: 'Fabricant', accessor: 'manufacturers_id' },
      { Header: 'Type', accessor: 'computertypes_id' },
      { Header: 'Modèle', accessor: 'computermodels_id' },
      { Header: 'N° Série', accessor: 'serial' },
      { Header: 'Processeur', accessor: 'processorInfo' },
      { Header: 'Mémoire', accessor: row => row.totalRam ? `${row.totalRam} MB` : 'N/A' },
      { Header: 'Type Mém.', accessor: 'memoryType' },
      { Header: 'Dernière Mod.', accessor: 'date_mod' },
      { Header: 'Taille DD', accessor: row => row.totalDiskSpace ? `${row.totalDiskSpace} MB` : 'N/A' },
      { Header: 'Groupe', accessor: 'groups_id' },
      { Header: 'N° Inventaire', accessor: 'otherserial' },
      { Header: 'Status', accessor: 'states_id' },
      { Header: 'Actions', accessor: 'actions' }
    ],
    []
  );

  // Configuration du tableau
  const tableInstance = useTable(
    {
      columns,
      data: currentComputers,
      initialState: { pageSize: computersPerPage }
    },
    useGlobalFilter,
    useSortBy
  );

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    rows,
    prepareRow,
  } = tableInstance;

  // Gestion du changement de page
  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  // Réinitialisation des filtres
  const resetFilters = () => {
    setSearchTerm('');
    setCurrentPage(0);
  };

  // Composant pour l'état vide
  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center py-12">
      <ServerCrash className="w-16 h-16 text-[#4B8B32] mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        Aucun ordinateur trouvé
      </h3>
      <p className="text-sm text-gray-500 text-center max-w-sm">
        Aucun ordinateur n'a été trouvé dans l'inventaire GLPI. Vérifiez votre connexion à GLPI ou essayez d'actualiser les données.
      </p>
    </div>
  );

  // Modal de détails
  const ComputerDetailsModal = ({ isOpen, onClose, computer }) => {
    if (!isOpen || !computer) return null;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">{computer.name || 'Détails de l\'ordinateur'}</h2>
            <button
              onClick={onClose}
              className="text-gray-600 hover:text-gray-900"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold text-lg mb-3 text-green-800">Informations générales</h3>
              <div className="space-y-2">
                <p><span className="font-medium">Nom:</span> {computer.name || 'N/A'}</p>
                <p><span className="font-medium">Entité:</span> {computer.entities_id || 'N/A'}</p>
                <p><span className="font-medium">Lieu:</span> {computer.locations_id || 'N/A'}</p>
                <p><span className="font-medium">Usager:</span> {computer.contact || 'N/A'}</p>
                <p><span className="font-medium">Groupe:</span> {computer.groups_id || 'N/A'}</p>
                <p><span className="font-medium">N° d'inventaire:</span> {computer.otherserial || 'N/A'}</p>
                <p><span className="font-medium">Dernière modification:</span> {computer.date_mod || 'N/A'}</p>
                <p><span className="font-medium">Status:</span> {computer.states_id || 'N/A'}</p>
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold text-lg mb-3 text-blue-800">Caractéristiques techniques</h3>
              <div className="space-y-2">
                <p><span className="font-medium">Fabricant:</span> {computer.manufacturers_id || 'N/A'}</p>
                <p><span className="font-medium">Type:</span> {computer.computertypes_id || 'N/A'}</p>
                <p><span className="font-medium">Modèle:</span> {computer.computermodels_id || 'N/A'}</p>
                <p><span className="font-medium">N° de série:</span> {computer.serial || 'N/A'}</p>
                <p><span className="font-medium">Adresse MAC:</span> {computer.macAddress || 'N/A'}</p>
                <p><span className="font-medium">Processeur:</span> {computer.processorInfo || 'N/A'}</p>
                <p><span className="font-medium">Mémoire:</span> {computer.totalRam ? `${computer.totalRam} GB` : 'N/A'}</p>
                <p><span className="font-medium">Type de mémoire:</span> {computer.memoryType || 'N/A'}</p>
                <p><span className="font-medium">Espace disque:</span> {computer.totalDiskSpace ? `${computer.totalDiskSpace} GB` : 'N/A'}</p>
              </div>
            </div>
          </div>

          {computer.details?.networkports && computer.details.networkports.length > 0 && (
            <div className="mt-6 bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-lg mb-3">Interfaces réseau</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Nom</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Adresse MAC</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Type</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {computer.details.networkports.map((port, index) => (
                      <tr key={index}>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{port.name || 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{port.mac || 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{port.instantiation_type || 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex justify-end mt-6">
            <button
              onClick={onClose}
              className="bg-gray-200 text-gray-700 px-4 py-2 rounded hover:bg-gray-300"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar />
      <div className="flex flex-1 min-h-screen overflow-hidden">
        <AdminSidebar />
        <div className="mt-20 flex-1 overflow-auto p-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-xl shadow-lg p-6 mx-auto"
          >
            <h1 className="text-xl font-bold text-gray-800 mb-6">Inventaire des Ordinateurs GLPI</h1>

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
                  onClick={handleRefresh}
                  disabled={isLoading}
                  className="flex items-center bg-[#4B8B32] text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                >
                  <RefreshCw className={`w-5 h-5 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                  {isLoading ? 'Chargement...' : 'Actualiser'}
                </button>
              </div>
            </div>

            {/* États de chargement, d'erreur et d'absence de données */}
            {isLoading ? (
              <div className="flex justify-center items-center h-32">
                <ArrowPathIcon className="h-8 w-8 text-green-500 animate-spin" />
              </div>
            ) : error ? (
              <div className="text-red-500 text-center p-4">
                Une erreur est survenue lors du chargement des données
              </div>
            ) : filteredComputers.length === 0 ? (
              <div className="bg-white rounded-lg shadow">
                <EmptyState />
              </div>
            ) : (
              // Tableau de données
              <div className="overflow-x-auto bg-white rounded-lg shadow">
                <table {...getTableProps()} className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-[#4B8B32] sticky top-0 z-10">
                    {headerGroups.map(headerGroup => {
                      const { key, ...headerGroupProps } = headerGroup.getHeaderGroupProps();
                      return (
                        <tr key={key} {...headerGroupProps}>
                          {headerGroup.headers.map(column => {
                            const { key: columnKey, ...columnProps } = column.getHeaderProps(column.getSortByToggleProps());
                            return (
                              <th
                                key={columnKey}
                                {...columnProps}
                                className="px-6 py-3 text-center text-xs font-medium text-white uppercase tracking-wider whitespace-nowrap"
                              >
                                <div className="flex items-center justify-center space-x-1">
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
                            );
                          })}
                        </tr>
                      );
                    })}
                  </thead>
                  <tbody {...getTableBodyProps()} className="bg-white divide-y divide-gray-200">
                    {rows.map(row => {
                      prepareRow(row);
                      // Extraire la clé des props
                      const { key, ...rowProps } = row.getRowProps();
                      return (
                        <tr
                          key={key}
                          {...rowProps}
                          className="hover:bg-gray-50 transition-colors duration-200"
                        >
                          {row.cells.map(cell => {
                            // Extraire la clé des props de la cellule
                            const { key: cellKey, ...cellProps } = cell.getCellProps();
                            return (
                              <td
                                key={cellKey}
                                {...cellProps}
                                className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-center"
                              >
                                {cell.column.id === 'actions' ? (
                                  <div className="flex justify-center space-x-3">
                                    <button
                                      className="text-blue-600 hover:bg-blue-600/10 p-2 rounded-full transition duration-300"
                                      title="Voir détails"
                                      onClick={() => handleViewDetails(row.original)}
                                    >
                                      <EyeIcon size={20} />
                                    </button>
                                  </div>
                                ) : (
                                  cell.render('Cell')
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {filteredComputers.length > 0 && (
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
          </motion.div>

          {/* Modal de détails de l'ordinateur */}
          <ComputerDetailsModal
            isOpen={isDetailsModalOpen}
            onClose={() => setIsDetailsModalOpen(false)}
            computer={selectedComputer}
          />

          {/* Notifications Toast */}
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="light"
          />
        </div>
      </div>
    </div>
  );
}