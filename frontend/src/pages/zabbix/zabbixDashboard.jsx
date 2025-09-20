/* eslint-disable react/no-unescaped-entities */
/* eslint-disable react/prop-types */
import { useState, useCallback, useMemo, useEffect } from 'react';
import { AlertCircle, Server, RefreshCcw, Search, Calendar } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import "leaflet/dist/leaflet.css";
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import Navbar from '../../components/Navbar';
import MetricChart from './MetricChart';
import MADAGASCAR_REGIONS from './constant';
import useZabbixAPI from './useZabbixAPI';
import useRealTimeUpdates from './useRealTimeUpdates';
import { format } from 'date-fns';
import { Button } from "@/components/ui/button";
import ChartModal from './ChartModal';
import TIME_RANGES from './TimeRange';

// Leaflet icon configuration
const createIcon = (color) => new L.Icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const greenIcon = createIcon('green');
const redIcon = createIcon('red');
const grayIcon = createIcon('grey');
const yellowIcon = createIcon('yellow');

// Map center component with proper initialization
const MapCenter = ({ center }) => {
  const map = useMap();

  useEffect(() => {
    if (map && center) {
      setTimeout(() => {
        map.invalidateSize();
        map.setView(center, 6);
      }, 100);
    }
  }, [center, map]);

  return null;
};


const ZabbixMapDashboard = () => {
  const [allHosts, setAllHosts] = useState([]);
  const [mapHosts, setMapHosts] = useState([]);
  const [selectedHost, setSelectedHost] = useState(null);
  const [metrics, setMetrics] = useState({});
  const [hostStatus, setHostStatus] = useState({});
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [timeRange, setTimeRange] = useState('today');
  const [mapCenter, setMapCenter] = useState([-18.7669, 46.8691]);
  const { makeRequest, getHostMetrics } = useZabbixAPI();

  const [regionStatus, setRegionStatus] = useState({});

  const [mapRefreshing, setMapRefreshing] = useState(false);

  // eslint-disable-next-line no-unused-vars
  const [dateRange, setDateRange] = useState({ from: null, to: null });
  const [selectedChart, setSelectedChart] = useState(null);

  const [isCustomTimeModalOpen, setIsCustomTimeModalOpen] = useState(false);

  const [customTimeFilter, setCustomTimeFilter] = useState({
    startDate: '',
    startTime: '00:00',
    endDate: '',
    endTime: '23:59'
  });


  const refreshMapData = useCallback(async () => {
    try {
      setMapRefreshing(true);
      setError(null);

      const hostGroups = await makeRequest('hostgroup.get', {
        filter: { name: ['Firewall'] }
      }, 'firewall_hostgroup');

      if (!hostGroups.length) {
        throw new Error('Firewall host group not found');
      }

      const firewallGroupId = hostGroups[0].groupid;

      // On ne récupère que les hôtes de la carte
      const mapHostsData = await makeRequest('host.get', {
        selectGroups: 'extend',
        selectInterfaces: 'extend',
        selectItems: 'extend',
        groupids: [firewallGroupId],
        monitored_hosts: true
      }, 'map_hosts_data');

      const filteredMapHosts = mapHostsData.filter(host =>
        MADAGASCAR_REGIONS.some(region =>
          host.groups.some(group =>
            group.name.toLowerCase().includes(region.name.toLowerCase())
          )
        )
      );

      // Mise à jour du statut uniquement pour les hôtes de la carte
      const statusMap = { ...hostStatus };
      const batchSize = 5;
      const batches = [];

      for (let i = 0; i < filteredMapHosts.length; i += batchSize) {
        batches.push(filteredMapHosts.slice(i, i + batchSize));
      }

      for (const batch of batches) {
        await Promise.all(
          batch.map(async (host) => {
            try {
              const items = await makeRequest('item.get', {
                hostids: host.hostid,
                search: { key_: 'icmpping' },
                searchWildcardsEnabled: true
              }, `host_status_${host.hostid}`);

              if (items.length > 0) {
                const history = await makeRequest('history.get', {
                  itemids: items[0].itemid,
                  sortfield: 'clock',
                  sortorder: 'DESC',
                  limit: 5
                }, `host_history_${host.hostid}`);

                statusMap[host.hostid] = history.some(item => parseInt(item.value) === 1);
              }
            } catch (error) {
              console.error(`Error checking status for host ${host.hostid}:`, error);
              statusMap[host.hostid] = false;
            }
          })
        );
      }

      setHostStatus(statusMap);
      setMapHosts(filteredMapHosts);
      setLastUpdate(new Date());
    } catch (err) {
      setError(err.message);
      console.error('Error refreshing map data:', err);
    } finally {
      setMapRefreshing(false);
    }
  }, [hostStatus, makeRequest]);

  const fetchHostData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Récupérer tous les groupes nécessaires
      const requiredGroups = await makeRequest('hostgroup.get', {
        filter: {
          name: [
            'Firewall',
            'Pointeuse biomètrique',
            'Serveurs',
          ]
        }
      }, 'required_hostgroups');

      if (!requiredGroups.length) {
        throw new Error('Required host groups not found');
      }

      const groupIds = requiredGroups.map(group => group.groupid);
      const groupMapping = requiredGroups.reduce((acc, group) => {
        acc[group.groupid] = group.name;
        return acc;
      }, {});

      const allHostsData = await makeRequest('host.get', {
        selectGroups: 'extend',
        selectInterfaces: 'extend',
        selectItems: 'extend',
        monitored_hosts: true
      }, 'all_hosts_data');

      // Vérifier le statut de ping pour tous les hôtes (pour la liste)
      const statusMap = {};
      const hostsStatusByRegion = {};

      // Calcul du statut pour tous les hosts (pour la liste)
      for (const host of allHostsData) {
        try {
          const items = await makeRequest('item.get', {
            hostids: host.hostid,
            search: { key_: 'icmpping' },
            searchWildcardsEnabled: true
          }, `host_status_${host.hostid}`);

          if (items.length > 0) {
            const history = await makeRequest('history.get', {
              itemids: items[0].itemid,
              sortfield: 'clock',
              sortorder: 'DESC',
              limit: 5
            }, `host_history_${host.hostid}`);

            const isPingable = history.some(item => parseInt(item.value) === 1);
            statusMap[host.hostid] = isPingable;

            // Vérifier si l'hôte appartient à un des groupes connus pour la carte
            const isKnownGroup = host.groups.some(group => 
              group.name === 'Firewall' || 
              group.name === 'Pointeuse biomètrique' || 
              group.name === 'Serveurs'
            );

            // Ne mettre à jour le statut de la région que pour les hôtes des groupes connus
            if (isKnownGroup) {
              const hostRegion = MADAGASCAR_REGIONS.find(region =>
                host.groups.some(group =>
                  group.name.toLowerCase().includes(region.name.toLowerCase())
                )
              );

              if (hostRegion) {
                const regionName = hostRegion.name.toLowerCase();
                if (!hostsStatusByRegion[regionName]) {
                  hostsStatusByRegion[regionName] = {
                    firewall: { exists: false, pingable: false },
                    others: { exists: false, allPingable: true }
                  };
                }

                const isFirewall = host.groups.some(
                  group => group.name === 'Firewall'
                );

                if (isFirewall) {
                  hostsStatusByRegion[regionName].firewall = {
                    exists: true,
                    pingable: isPingable
                  };
                } else {
                  hostsStatusByRegion[regionName].others.exists = true;
                  if (!isPingable) {
                    hostsStatusByRegion[regionName].others.allPingable = false;
                  }
                }
              }
            }
          } else {
            statusMap[host.hostid] = false;
          }
        } catch (error) {
          console.error(`Error checking status for host ${host.hostid}:`, error);
          statusMap[host.hostid] = false;
        }
      }

      // Calculer le statut final pour chaque région
      const finalRegionStatus = {};
      Object.entries(hostsStatusByRegion).forEach(([regionName, status]) => {
        if (!status.firewall.exists) {
          finalRegionStatus[regionName] = 'gray';
        } else if (!status.firewall.pingable) {
          finalRegionStatus[regionName] = 'red';
        } else if (status.others.exists && !status.others.allPingable) {
          finalRegionStatus[regionName] = 'yellow';
        } else {
          finalRegionStatus[regionName] = 'green';
        }
      });

      setRegionStatus(finalRegionStatus);
      setHostStatus(statusMap);
      setAllHosts(allHostsData);
      setMapHosts(allHostsData);

      if (selectedHost) {
        const hostMetrics = await getHostMetrics(selectedHost.hostid, TIME_RANGES[timeRange].days);
        setMetrics(hostMetrics);
      }

      setLastUpdate(new Date());
    } catch (err) {
      setError(err.message);
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedHost, getHostMetrics, makeRequest, timeRange]);


  const getHostsForRegion = (region) => {
    return allHosts.filter(h =>
      h.groups.some(group =>
        group.name.toLowerCase().includes(region.name.toLowerCase())
      )
    );
  };
  
  const getFirewallHost = (hosts) => {
    return hosts.find(h =>
      h.groups.some(group => group.name === 'Firewall')
    );
  };
  
  const getNonPingableHosts = (hosts) => {
    return hosts.filter(h => 
      !hostStatus[h.hostid] && 
      h.groups.some(group => 
        group.name === 'Pointeuse biomètrique' || 
        group.name === 'Serveurs'
      )
    );
  };


  useRealTimeUpdates(fetchHostData);

  const handleHostSelect = async (host) => {
    setSelectedHost(host);
    try {
      const hostMetrics = await getHostMetrics(host.hostid, TIME_RANGES[timeRange].days);
      setMetrics(hostMetrics);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRegionSelect = (regionName) => {
    setSelectedRegion(regionName);
    const region = MADAGASCAR_REGIONS.find(r => r.name === regionName);
    if (region) {
      setMapCenter([region.lat, region.lng]);
    }
  };

  const handleMarkerClick = (region) => {
    // Trouver le firewall de la région
    const firewallHost = mapHosts.find(h =>
      h.groups.some(group => group.name.toLowerCase().includes(region.name.toLowerCase())) &&
      h.groups.some(group => group.name === 'Firewall')
    );
    
    if (firewallHost) {
      handleHostSelect(firewallHost);
    }
    handleRegionSelect(region.name);
  };

  // Filter hosts based on search term and selected region
  const filteredHosts = useMemo(() => {
    return allHosts.filter(host => {
      const matchesSearch = host.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRegion = selectedRegion === 'all' ||
        host.groups.some(group =>
          group.name.toLowerCase().includes(selectedRegion.toLowerCase())
        );
      return matchesSearch && matchesRegion;
    });
  }, [allHosts, searchTerm, selectedRegion]);

  useEffect(() => {
    if (selectedHost && timeRange) {
      const fetchMetrics = async () => {
        try {
          if (timeRange === 'custom' && customTimeFilter.startDate) {
            const startDateTime = new Date(`${customTimeFilter.startDate}T${customTimeFilter.startTime}`);
            const endDateTime = customTimeFilter.endDate
              ? new Date(`${customTimeFilter.endDate}T${customTimeFilter.endTime}`)
              : new Date(`${customTimeFilter.startDate}T23:59`);

            const days = Math.ceil((endDateTime - startDateTime) / (1000 * 60 * 60 * 24));
            const hostMetrics = await getHostMetrics(
              selectedHost.hostid,
              days,
              { from: startDateTime, to: endDateTime }
            );
            setMetrics(hostMetrics);
          } else {
            const hostMetrics = await getHostMetrics(selectedHost.hostid, TIME_RANGES[timeRange].days);
            setMetrics(hostMetrics);
          }
        } catch (err) {
          setError(err.message);
        }
      };
      fetchMetrics();
    }
  }, [timeRange, selectedHost, customTimeFilter, getHostMetrics]);

  const handleCustomTimeFilterChange = (field, value) => {
    setCustomTimeFilter(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const TimeRangeSelector = () => (
    <div className="flex space-x-2 items-center">
      <Select value={timeRange} onValueChange={setTimeRange}>
        <SelectTrigger className="w-[180px]">
          <Calendar className="w-4 h-4 mr-2" />
          <SelectValue placeholder="Sélectionner une période" />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(TIME_RANGES).map(([key, { label }]) => (
            <SelectItem key={key} value={key}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {timeRange === 'custom' && (
        <Button variant="outline" onClick={() => setIsCustomTimeModalOpen(true)}>
          Personnaliser
        </Button>
      )}
    </div>
  );

  const CustomTimeFilterModal = () => {
    const [localError, setLocalError] = useState(null);

    const handleApplyCustomTimeFilter = async () => {
      if (!customTimeFilter.startDate) {
        setLocalError('Veuillez sélectionner une date de début');
        return;
      }

      try {
        setTimeRange('custom');
        const startDateTime = new Date(`${customTimeFilter.startDate}T${customTimeFilter.startTime}`);
        const endDateTime = customTimeFilter.endDate
          ? new Date(`${customTimeFilter.endDate}T${customTimeFilter.endTime}`)
          : new Date(`${customTimeFilter.startDate}T23:59`);

        // Validate date range
        if (endDateTime < startDateTime) {
          setLocalError('La date de fin doit être postérieure à la date de début');
          return;
        }

        const days = Math.ceil((endDateTime - startDateTime) / (1000 * 60 * 60 * 24));

        if (selectedHost) {
          const hostMetrics = await getHostMetrics(
            selectedHost.hostid,
            days,
            { from: startDateTime, to: endDateTime }
          );
          setMetrics(hostMetrics);
        }

        // Clear any previous errors
        setLocalError(null);
        setIsCustomTimeModalOpen(false);
      } catch (err) {
        setLocalError(err.message);
      }
    };

    return (
      <Dialog
        open={isCustomTimeModalOpen}
        onOpenChange={(open) => {
          setIsCustomTimeModalOpen(open);
          // Reset local error when closing
          if (!open) setLocalError(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Filtrage personnalisé</DialogTitle>
          </DialogHeader>

          {localError && (
            <div className="bg-red-50 border border-red-300 text-red-800 p-3 rounded-lg flex justify-between items-center">
              <p>{localError}</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocalError(null)}
                className="text-red-800 hover:bg-red-100"
              >
                Fermer
              </Button>
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block mb-2">Date de début</label>
                <input
                  type="date"
                  value={customTimeFilter.startDate}
                  onChange={(e) => {
                    handleCustomTimeFilterChange('startDate', e.target.value);
                    // Clear any previous errors when user starts interacting
                    setLocalError(null);
                  }}
                  className="w-full border rounded p-2"
                  required
                />
                <input
                  type="time"
                  value={customTimeFilter.startTime}
                  onChange={(e) => handleCustomTimeFilterChange('startTime', e.target.value)}
                  className="w-full border rounded p-2 mt-2"
                  defaultValue="00:00"
                />
              </div>
              <div>
                <label className="block mb-2">Date de fin (optionnel)</label>
                <input
                  type="date"
                  value={customTimeFilter.endDate}
                  onChange={(e) => {
                    handleCustomTimeFilterChange('endDate', e.target.value);
                    // Clear any previous errors when user starts interacting
                    setLocalError(null);
                  }}
                  className="w-full border rounded p-2"
                  min={customTimeFilter.startDate} // Prevent selecting date before start date
                />
                <input
                  type="time"
                  value={customTimeFilter.endTime}
                  onChange={(e) => handleCustomTimeFilterChange('endTime', e.target.value)}
                  className="w-full border rounded p-2 mt-2"
                  defaultValue="23:59"
                />
              </div>
            </div>
            <p className="text-sm text-gray-500">
              * Si aucune date de fin n'est spécifiée, la période sera limitée à la journée de début.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCustomTimeModalOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleApplyCustomTimeFilter}>
              Appliquer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  };

  const MetricSection = ({ title, data, color }) => (
    <div className="bg-gray-50 p-4 rounded-lg">
      <div className="flex justify-between items-center mb-2">
        <h3 className="font-semibold">{title}</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedChart({ title, data, color })}
        >
          Agrandir
        </Button>
      </div>
      <div className="h-48">
        <MetricChart
          data={data}
          color={color}
          timeRange={timeRange === 'custom'
            ? `${format(dateRange.from, "P")} - ${format(dateRange.to, "P")}`
            : TIME_RANGES[timeRange].label}
        />
      </div>
    </div>
  );

  return (
    <div className="h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 overflow-hidden pt-16">
        <div className="h-full p-4 overflow-hidden">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Erreur</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-[calc(100vh-8rem)]">
            {/* Map and Hosts Section */}
            <div className="grid grid-cols-2 gap-4 h-full">
              {/* Map Section */}
              <div className="bg-white rounded-lg shadow-lg p-4 flex flex-col overflow-hidden">
                <div className="p-4 flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={refreshMapData}
                      disabled={mapRefreshing}
                      className="flex items-center gap-2"
                    >
                      <RefreshCcw className={`h-4 w-4 ${mapRefreshing ? 'animate-spin' : ''}`} />
                      Actualiser
                    </Button>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">
                        Dernière mise à jour: {lastUpdate.toLocaleTimeString()}
                      </span>
                      <RefreshCcw
                        className={`h-5 w-5 cursor-pointer ${loading ? 'animate-spin' : ''}`}
                        onClick={fetchHostData}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex-1 relative z-0">
                  <MapContainer
                    key={`map-${mapCenter[0]}-${mapCenter[1]}`}
                    center={mapCenter}
                    zoom={6}
                    style={{ position: 'absolute', height: '100%', width: '100%' }}
                    className="rounded-lg"
                  >
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <MapCenter center={mapCenter} />
                    {MADAGASCAR_REGIONS.map((region) => {
                      const regionName = region.name.toLowerCase();
                      const status = regionStatus[regionName] || 'gray';
                      const icon = status === 'green' ? greenIcon :
                        status === 'yellow' ? yellowIcon :
                          status === 'red' ? redIcon :
                            grayIcon;

                      const host = mapHosts.find(h =>
                        h.groups.some(group =>
                          group.name.toLowerCase().includes(region.name.toLowerCase())
                        )
                      );

                      return (
                        <Marker
                        key={region.name}
                        position={[region.lat, region.lng]}
                        icon={icon}
                        eventHandlers={{
                          click: () => handleMarkerClick(region, host),
                        }}
                      >
                        <Popup>
                          <div className="p-2">
                            <h3 className="font-bold">{region.name}</h3>
                            {status === 'green' && (
                              <>
                                <p className="text-sm text-gray-600">Firewall: Opérationnel</p>
                                {getFirewallHost(getHostsForRegion(region)) && (
                                  <p className="text-sm text-green-600">
                                    {getFirewallHost(getHostsForRegion(region)).name}
                                  </p>
                                )}
                              </>
                            )}
                            {status === 'yellow' && (
                              <>
                                <p className="text-sm text-gray-600">Firewall: Opérationnel</p>
                                <p className="text-sm text-yellow-600">Équipements non pingables:</p>
                                {getNonPingableHosts(getHostsForRegion(region)).map(h => {
                                  const hostType = h.groups.find(group => 
                                    group.name === 'Pointeuse biomètrique' || 
                                    group.name === 'Serveurs'
                                  )?.name;
                                  return (
                                    <div key={h.hostid} className="text-sm text-yellow-600 pl-2 border-l-2 border-yellow-400 mt-1">
                                      <p className="font-medium">{h.name}</p>
                                      <p className="text-xs text-yellow-700">Type: {hostType}</p>
                                    </div>
                                  );
                                })}
                              </>
                            )}
                            {status === 'red' && (
                              <>
                                <p className="text-sm text-red-600">Firewall: Non pingable</p>
                                {getFirewallHost(getHostsForRegion(region)) && (
                                  <p className="text-sm text-red-600">
                                    {getFirewallHost(getHostsForRegion(region)).name}
                                  </p>
                                )}
                              </>
                            )}
                            {status === 'gray' && (
                              <p className="text-sm text-gray-500">Aucun firewall trouvé</p>
                            )}
                          </div>
                        </Popup>
                      </Marker>
                      );
                    })}
                  </MapContainer>
                </div>
              </div>

              {/* Hosts List Section */}
              <div className="bg-white rounded-lg shadow-lg p-4 flex flex-col">
                <div className="p-4 space-y-4">
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <input
                        type="text"
                        placeholder="Rechercher un host..."
                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>

                    <select
                      className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={selectedRegion}
                      onChange={(e) => handleRegionSelect(e.target.value)}
                    >
                      <option value="all">Toutes les régions</option>
                      {MADAGASCAR_REGIONS.map((region) => (
                        <option key={region.name} value={region.name}>
                          {region.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto max-h-[calc(100vh-20rem)] pr-2">
                  <div className="space-y-2">
                    {filteredHosts
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map(host => (
                        <div
                          key={host.hostid}
                          className={`p-3 rounded-lg cursor-pointer transition-colors ${selectedHost?.hostid === host.hostid
                            ? 'bg-blue-100'
                            : 'hover:bg-gray-100'
                            }`}
                          onClick={() => handleHostSelect(host)}
                        >
                          <div className="flex items-center gap-2">
                            <Server
                              size={20}
                              className={hostStatus[host.hostid] ? 'text-green-600' : 'text-red-600'}
                            />
                            <span className="font-medium">{host.name}</span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Metrics Section */}
            <div className="bg-white rounded-lg shadow-lg p-4 flex flex-col">
              <div className="p-4">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">
                      {selectedHost ? `${selectedHost.name}` : 'METRIQUES'}
                    </h2>
                    {selectedHost && timeRange && (
                      <p className="text-sm text-gray-500 mt-1">
                        {timeRange === 'custom' && customTimeFilter.startDate
                          ? `Période personnalisée: ${customTimeFilter.startDate
                            ? format(new Date(customTimeFilter.startDate), 'dd/MM/yyyy')
                            : ''
                          }${customTimeFilter.endDate
                            ? ` - ${format(new Date(customTimeFilter.endDate), 'dd/MM/yyyy')}`
                            : ''
                          } (${customTimeFilter.startTime} - ${customTimeFilter.endTime})`
                          : TIME_RANGES[timeRange].label}
                      </p>
                    )}
                  </div>
                  <TimeRangeSelector />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto max-h-[calc(100vh-20rem)] pr-2">
                {selectedHost ? (
                  <div className="space-y-4">
                    <MetricSection
                      title="Disponibilité"
                      data={metrics.icmp_ping || []}
                      color="#22C55E"
                    />
                    <MetricSection
                      title="Temps de réponse (s)"
                      data={metrics.icmp_response_time || []}
                      color="#3B82F6"
                    />
                    <MetricSection
                      title="Perte de paquets (%)"
                      data={metrics.icmp_loss || []}
                      color="#EF4444"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    Sélectionnez un site pour voir ses métriques
                  </div>
                )}
              </div>
            </div>
          </div>

          <CustomTimeFilterModal />

          {selectedChart && (
            <ChartModal
              isOpen={!!selectedChart}
              onClose={() => setSelectedChart(null)}
              title={selectedChart.title}
            >
              <div className="h-[70vh] w-full">
                <MetricChart
                  data={selectedChart.data}
                  color={selectedChart.color}
                  timeRange={timeRange === 'custom'
                    ? `${format(dateRange.from, "dd/MM/yyyy")} - ${format(dateRange.to, "dd/MM/yyyy")}`
                    : TIME_RANGES[timeRange].label}
                  fullscreen={true}
                />
              </div>
            </ChartModal>
          )}
        </div>
      </div>
    </div>
  );
};

export default ZabbixMapDashboard;