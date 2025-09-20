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
import useGlpiApi from './useGlpiApi';

export default function Peripheriques() {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [peripherals, setPeripherals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPeripheral, setSelectedPeripheral] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const peripheralsPerPage = 7;

  const {
    error,
    initSession,
    killSession,
    getAllPeripheral,
    getPeripherieDetails,
  } = useGlpiApi();

  useEffect(() => {
    const fetchPeripherals = async () => {
      try {
        setIsLoading(true);
        const sessionToken = await initSession();
        const peripheralsData = await getAllPeripheral(sessionToken);

        if (peripheralsData && Array.isArray(peripheralsData)) {
          const enhancedPeripheralsPromises = peripheralsData.map(async (peripheral) => {
            if (peripheral.id) {
              try {
                const details = await getPeripherieDetails(peripheral.id, sessionToken);
                return {
                  ...peripheral,
                  details
                };
              } catch (detailsError) {
                console.error(`Erreur lors de la récupération des détails pour le périphérique ${peripheral.id}:`, detailsError);
                return peripheral;
              }
            }
            return peripheral;
          });

          const enhancedPeripherals = await Promise.all(enhancedPeripheralsPromises);
          setPeripherals(enhancedPeripherals);
        }

        await killSession(sessionToken);
      } catch (err) {
        console.error("Erreur lors du chargement des périphériques:", err);
        toast.error("Impossible de charger les périphériques");
      } finally {
        setIsLoading(false);
      }
    };

    fetchPeripherals();
  }, []);

  const handleViewDetails = (peripheral) => {
    setSelectedPeripheral(peripheral);
    setIsDetailsModalOpen(true);
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const sessionToken = await initSession();
      const peripheralsData = await getAllPeripheral(sessionToken);

      if (peripheralsData && Array.isArray(peripheralsData)) {
        const enhancedPeripheralsPromises = peripheralsData.map(async (peripheral) => {
          if (peripheral.id) {
            try {
              const details = await getPeripherieDetails(peripheral.id, sessionToken);
              return {
                ...peripheral,
                details
              };
            } catch (detailsError) {
              console.error(`Erreur lors de la récupération des détails pour le périphérique ${peripheral.id}:`, detailsError);
              return peripheral;
            }
          }
          return peripheral;
        });

        const enhancedPeripherals = await Promise.all(enhancedPeripheralsPromises);
        setPeripherals(enhancedPeripherals);
        toast.success("Données actualisées avec succès");
      }

      await killSession(sessionToken);
    } catch (err) {
      console.error("Erreur lors de l'actualisation des périphériques:", err);
      toast.error("Impossible d'actualiser les périphériques");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredPeripherals = useMemo(() => {
    return peripherals.filter(peripheral =>
      peripheral.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      peripheral.serial?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (peripheral.contact && peripheral.contact.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [peripherals, searchTerm]);

  const {
    currentPeripherals,
    totalPages
  } = useMemo(() => {
    const indexOfLastPeripheral = (currentPage + 1) * peripheralsPerPage;
    const indexOfFirstPeripheral = currentPage * peripheralsPerPage;
    return {
      currentPeripherals: filteredPeripherals.slice(indexOfFirstPeripheral, indexOfLastPeripheral),
      totalPages: Math.ceil(filteredPeripherals.length / peripheralsPerPage)
    };
  }, [filteredPeripherals, currentPage, peripheralsPerPage]);

  const columns = useMemo(
    () => [
      { 
        Header: 'NOM',
        accessor: 'name'
      },
      {
        Header: 'ENTITÉ',
        accessor: 'entities_id'
      },
      {
        Header: 'STATUT',
        accessor: 'states_id'
      },
      {
        Header: 'FABRICANT',
        accessor: 'manufacturers_id'
      },
      {
        Header: 'LIEU',
        accessor: 'locations_id'
      },
      {
        Header: 'TYPE',
        accessor: 'peripheraltypes_id'
      },
      {
        Header: 'MODÈLE',
        accessor: 'peripheralmodels_id'
      },
      {
        Header: 'DERNIÈRE MODIFICATION',
        accessor: 'date_mod'
      },
      {
        Header: 'USAGER',
        accessor: 'contact'
      },
      {
        Header: 'Actions',
        accessor: 'actions'
      }
    ],
    []
  );

  const tableInstance = useTable(
    {
      columns,
      data: currentPeripherals,
      initialState: { pageSize: peripheralsPerPage }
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

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setCurrentPage(0);
  };

  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center py-12">
      <ServerCrash className="w-16 h-16 text-[#4B8B32] mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        Aucun périphérique trouvé
      </h3>
      <p className="text-sm text-gray-500 text-center max-w-sm">
        Aucun périphérique n'a été trouvé dans l'inventaire GLPI. Vérifiez votre connexion à GLPI ou essayez d'actualiser les données.
      </p>
    </div>
  );

  
  const PeripheralDetailsModal = ({ isOpen, onClose, peripheral }) => {
    if (!isOpen || !peripheral) return null;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">{peripheral.name || 'Détails du périphérique'}</h2>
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
                <p><span className="font-medium">Nom:</span> {peripheral.name || 'N/A'}</p>
                <p><span className="font-medium">Entité:</span> {peripheral.entities_id || 'N/A'}</p>
                <p><span className="font-medium">Statut:</span> {peripheral.states_id || 'N/A'}</p>
                <p><span className="font-medium">Lieu:</span> {peripheral.locations_id || 'N/A'}</p>
                <p><span className="font-medium">Usager:</span> {peripheral.contact || 'N/A'}</p>
                <p><span className="font-medium">Dernière modification:</span> {peripheral.date_mod || 'N/A'}</p>
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold text-lg mb-3 text-blue-800">Caractéristiques techniques</h3>
              <div className="space-y-2">
                <p><span className="font-medium">Fabricant:</span> {peripheral.manufacturers_id || 'N/A'}</p>
                <p><span className="font-medium">Type:</span> {peripheral.peripheraltypes_id || 'N/A'}</p>
                <p><span className="font-medium">Modèle:</span> {peripheral.peripheralmodels_id || 'N/A'}</p>
              </div>
            </div>
          </div>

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
            <h1 className="text-xl font-bold text-gray-800 mb-6">Inventaire des Périphériques GLPI</h1>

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

            {isLoading ? (
              <div className="flex justify-center items-center h-32">
                <ArrowPathIcon className="h-8 w-8 text-green-500 animate-spin" />
              </div>
            ) : error ? (
              <div className="text-red-500 text-center p-4">
                Une erreur est survenue lors du chargement des données
              </div>
            ) : filteredPeripherals.length === 0 ? (
              <div className="bg-white rounded-lg shadow">
                <EmptyState />
              </div>
            ) : (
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
                        const { key, ...rowProps } = row.getRowProps();
                        return (
                          <tr
                            key={key}
                            {...rowProps}
                            className="hover:bg-gray-50 transition-colors duration-200"
                          >
                            {row.cells.map(cell => {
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
  
              {filteredPeripherals.length > 0 && (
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
                    containerClassName={"flex items-center"}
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
  
            <PeripheralDetailsModal
              isOpen={isDetailsModalOpen}
              onClose={() => setIsDetailsModalOpen(false)}
              peripheral={selectedPeripheral}
            />
  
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