/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react/no-unescaped-entities */
import { Filter } from "lucide-react";
import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { Link } from 'react-router-dom';
import "leaflet/dist/leaflet.css";
import L from "leaflet"
import '../pages/dashboard/DashboardToliaraNational';
import '../pages/dashboard/DashboardToliaraVente';
import '../pages/dashboard/DashboardFortDauphin';
import '../pages/dashboard/DashboardEjeda';
import '../pages/dashboard/DashboardFianarantsoaMahazengy';
import '../pages/dashboard/DashboardFianarantsoaAntarandolo';
import '../pages/dashboard/DashboardManakara';
import '../pages/dashboard/DashboardAntsirabe';
import '../pages/dashboard/DashboardMorondava';
import '../pages/dashboard/DashboardAntananarivoAntanjombato';
import '../pages/dashboard/DashboardAntananarivoMahamasina';
import '../pages/dashboard/DashboardToamasina';
import '../pages/dashboard/DashboardMahajanga';
import '../pages/dashboard/DashboardAntsohihy';
import '../pages/dashboard/DashboardAntsiranana';
import '../pages/dashboard/DashboardAntalaha';;

delete L.Icon.Default.prototype._getIconUrl;

const greenIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const MADAGASCAR_REGIONS = [
  {
    name: "Toliara (Direction National)",
    lat: -23.3383,
    lng: 43.6783
  },
  {
    name: "Toliara (Vente)",
    lat: -23.3528,
    lng: 43.6797
  },
  {
    name: "Fort-dauphin",
    lat: -25.0279,
    lng: 46.9853
  },
  {
    name: "Ejeda",
    lat: -24.3587,
    lng: 44.5168
  },
  {
    name: "Fianarantsoa (Mahazengy)",
    lat: -21.4853,
    lng: 47.0606
  },
  {
    name: "Fianarantsoa (Antarandolo)",
    lat: -21.4431,
    lng: 47.0908
  },
  {
    name: "Manakara",
    lat: -22.1471,
    lng: 48.0134
  },
  {
    name: "Antsirabe",
    lat: -19.8683,
    lng: 47.0328
  },
  {
    name: "Morondava",
    lat: -20.2891,
    lng: 44.3185
  },
  {
    name: "Antananarivo (Antanjombato)",
    lat: -18.9149,
    lng: 47.5244
  },
  {
    name: "Antananarivo (Mahamasina)",
    lat: -18.9182,
    lng: 47.5235
  },
  {
    name: "Toamasina",
    lat: -18.1496,
    lng: 49.4024
  },
  {
    name: "Mahajanga",
    lat: -15.7167,
    lng: 46.3167
  },
  {
    name: "Antsohihy",
    lat: -14.8783,
    lng: 47.9867
  },
  {
    name: "Antsiranana",
    lat: -12.2787,
    lng: 49.2917
  },
  {
    name: "Antalaha",
    lat: -14.9004,
    lng: 50.2804
  }
];

const EQUIPMENT_STATUS = {
  "Toliara (Direction National)": [
    { name: "Serveur Principal", ip: "192.168.1.1", status: "online", latency: "20ms" },
    { name: "Switch réseau", ip: "192.168.1.2", status: "online", latency: "15ms" },
    { name: "Routeur", ip: "192.168.1.3", status: "offline", latency: "-" }
  ],
  "Toliara (Vente)": [
    { name: "Serveur", ip: "192.168.2.1", status: "online", latency: "18ms" },
    { name: "Switch", ip: "192.168.2.2", status: "warning", latency: "120ms" }
  ],
  "Fianarantsoa (Mahazengy)": [
    { name: "Serveur", ip: "192.168.2.1", status: "online", latency: "18ms" },
    { name: "Switch", ip: "192.168.2.2", status: "warning", latency: "120ms" }
  ],
  "Fianarantsoa (Antarandolo)": [
    { name: "Serveur", ip: "192.168.2.1", status: "online", latency: "18ms" },
    { name: "Switch", ip: "192.168.2.2", status: "warning", latency: "120ms" }
  ],
  "Fort-dauphin": [
    { name: "Serveur", ip: "192.168.2.1", status: "online", latency: "18ms" },
    { name: "Switch", ip: "192.168.2.2", status: "warning", latency: "120ms" }
  ],
  "Manakara": [
    { name: "Serveur", ip: "192.168.2.1", status: "online", latency: "18ms" },
    { name: "Switch", ip: "192.168.2.2", status: "warning", latency: "120ms" }
  ],
  "Antsirabe": [
    { name: "Serveur", ip: "192.168.2.1", status: "online", latency: "18ms" },
    { name: "Switch", ip: "192.168.2.2", status: "warning", latency: "120ms" }
  ]
};

const REGION_ROUTES = {
  "Toliara (Direction National)": "/Toliara/National",
  "Toliara (Vente)": "/Toliara/Vente",
  "Fort-dauphin": "/Fort-dauphin",
  "Ejeda": "/Ejeda",
  "Fianarantsoa (Mahazengy)": "/Fianarantsoa/Mahazengy",
  "Fianarantsoa (Antarandolo)": "/Fianarantsoa/Antarandolo",
  "Manakara": "/Manakara",
  "Antsirabe": "/Antsirabe",
  "Morondava": "/Morondava",
  "Antananarivo (Antanjombato)": "/Antananarivo/Antanjombato",
  "Antananarivo (Mahamasina)": "/Antananarivo/Mahamasina",
  "Toamasina": "/Toamasina",
  "Mahajanga": "/Mahajanga",
  "Antsohihy": "/Antsohihy",
  "Antsiranana": "/Antsiranana",
  "Antalaha": "/Antalaha"
};

const MadagascarInterface = () => {
  const [filteredRegions, setFilteredRegions] = useState(MADAGASCAR_REGIONS);
  const [filterCriteria, setFilterCriteria] = useState({
    name: "",
  });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [equipmentData, setEquipmentData] = useState([]);

  const updatePingStatus = () => {
    if (selectedRegion && EQUIPMENT_STATUS[selectedRegion]) {
      const updatedData = EQUIPMENT_STATUS[selectedRegion].map(equipment => ({
        ...equipment,
        latency: equipment.status === 'online'
          ? `${Math.floor(Math.random() * 100 + 10)}ms`
          : '-'
      }));
      setEquipmentData(updatedData);
    }
  };

  useEffect(() => {
    if (selectedRegion) {
      updatePingStatus();
      const interval = setInterval(updatePingStatus, 5000);
      return () => clearInterval(interval);
    }
  }, [selectedRegion]);

  const handleFilter = () => {
    const filtered = MADAGASCAR_REGIONS.filter((region) => {
      return (
        filterCriteria.name === "" ||
        region.name.toLowerCase().includes(filterCriteria.name.toLowerCase())
      );
    });
    setFilteredRegions(filtered);
    setSelectedRegion(filterCriteria.name);
    setIsDialogOpen(false);
  };

  const resetFilter = () => {
    setFilterCriteria({ name: "" });
    setFilteredRegions(MADAGASCAR_REGIONS);
    setSelectedRegion(null);
    setEquipmentData([]);
    setIsDialogOpen(false);
  };

  return (
    <div className="right-0 flex flex-col w-2/5 bg-white mt-2 border border-gray-50 h-full shadow-lg rounded-lg">
      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="flex-1 p-4 mt-3 relative">
          <div className="bg-white rounded-lg shadow-md h-full flex flex-col">

            <div className="flex justify-between items-center border-b">
              <div
                className="flex items-center space-x-2 cursor-pointer text-[#4B8B32]"
                onClick={() => setIsDialogOpen(true)}
              >
                <Filter size={24} />
                <span className="font-bold">Filtrer</span>
              </div>
              <div className="flex space-x-4 text-sm">
                <p>Total des régions: {filteredRegions.length}</p>
              </div>
            </div>

            {/* Modifiez cette section pour un affichage côte à côte */}
            <div className="flex flex-grow gap-4 p-4">
              <div className="w-1/2 bg-gray-50 rounded-lg">
                <MapContainer
                  center={[-18.7669, 46.8691]}
                  zoom={6}
                  style={{ height: "100%", width: "100%" }}
                  className="map rounded-lg"
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />

                  {filteredRegions.map((region, index) => (
                    <Marker
                      key={index}
                      position={[region.lat, region.lng]}
                      icon={greenIcon}
                      eventHandlers={{
                        click: () => {
                          setSelectedRegion(region.name);
                          updatePingStatus();
                        },
                      }}
                    >
                      <Popup>
                        <div className="flex flex-col space-y-2">
                          <h3 className="font-bold text-lg">{region.name}</h3>
                          <p className="text-sm text-gray-600">
                            Coordonnées: {region.lat.toFixed(4)}, {region.lng.toFixed(4)}
                          </p>
                          <Link
                            to={REGION_ROUTES[region.name] || '/dashboard'}
                            className='mt-2 block w-full bg-[#4B8B32] hover:bg-green-600 text-white text-center px-4 py-2 rounded-md text-sm font-medium duration-200'
                          >
                            Superviser
                          </Link>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>

              <div className="w-1/2 bg-white rounded-lg shadow-md h-full overflow-auto">
                {selectedRegion && equipmentData.length > 0 ? (
                  <div>
                    <h6 className="text-sm font-bold mb-4 text-[#4B8B32] top-0 bg-white">
                      État des équipements - {selectedRegion}
                    </h6>
                    <div className="h-full overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50 sticky z-10">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Hôte
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              IP
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Ping
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Temps
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white h-full divide-y divide-gray-200">
                          {equipmentData.map((equipment, index) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-6 py-4 whitespace-nowrap">
                                {equipment.name}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                {equipment.ip}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${equipment.status === 'online'
                                  ? 'bg-green-100 text-green-800'
                                  : equipment.status === 'warning'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-red-100 text-red-800'
                                  }`}>
                                  {equipment.status === 'online' ? 'Actif' : 'Inactif'}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                {equipment.latency}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-500 h-full flex items-center justify-center">
                    <p>Sélectionnez une région sur la carte pour voir l'état des équipements</p>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </div>

      {isDialogOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm z-50 flex justify-center items-center"
          style={{ zIndex: 1000 }}
        >
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-lg w-full">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6">
              Filtrer les régions
            </h2>

            <div className="mb-4">
              <label className="block text-gray-700 font-medium mb-2">
                Sélectionner une région
              </label>
              <select
                value={filterCriteria.name}
                onChange={(e) =>
                  setFilterCriteria({ ...filterCriteria, name: e.target.value })
                }
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring focus:ring-[#4B8B32] focus:border-[#4B8B32]"
              >
                <option value="">Toutes les régions</option>
                {MADAGASCAR_REGIONS.map((region, index) => (
                  <option key={index} value={region.name}>
                    {region.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={resetFilter}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"
              >
                Réinitialiser
              </button>
              <button
                onClick={handleFilter}
                className="px-4 py-2 bg-[#4B8B32] text-white rounded-lg hover:bg-green-600 transition"
              >
                Appliquer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

};

export default MadagascarInterface;