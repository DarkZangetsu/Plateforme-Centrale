/* eslint-disable no-unused-vars */
import { useState } from 'react';
import axios from 'axios';

// Configuration de l'API
const apiConfig = {
  url: "http://10.85.1.241/glpi",
  app_token: "EDjHYYPOine5Q02K4ZtK5OT9ata3opddY4hzSTsJ",
  user_token: "0Ml1CKelKY8dQ8peBIXeObhiVjFFs36Ye9qLKvEL"
};

// Constantes améliorées pour la gestion des timeout et retry
const RETRY_DELAY = 2000;
const SESSION_TIMEOUT = 15000;
const REQUEST_TIMEOUT = 15000;
const KILL_SESSION_TIMEOUT = 10000;

const INITIAL_TIMEOUT = 5000;
const MAX_TIMEOUT = 20000;
const TIMEOUT_INCREMENT = 5000;

const useGlpiApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sessionToken, setSessionToken] = useState(null);

  // Helper pour réessayer les requêtes en cas d'échec
  const retryRequest = async (requestFn, maxRetries = 3) => {
    let lastError;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await requestFn();
      } catch (err) {
        lastError = err;
        console.warn(`Tentative ${attempt + 1}/${maxRetries} échouée, nouvelle tentative dans ${RETRY_DELAY}ms`, err.message);
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      }
    }
    throw lastError;
  };

  // Initialiser la session
  const initSession = async () => {
    setLoading(true);
    try {
      const response = await retryRequest(() => axios.get(
        `${apiConfig.url}/apirest.php/initSession`,
        {
          headers: {
            'Authorization': `user_token ${apiConfig.user_token}`,
            'Content-Type': 'application/json',
            'App-Token': apiConfig.app_token
          },
          timeout: SESSION_TIMEOUT
        }
      ));

      if (response.status === 200 && response.data.session_token) {
        setSessionToken(response.data.session_token);
        return response.data.session_token;
      }
      throw new Error('Échec de l\'initialisation de la session');
    } catch (err) {
      setError(`Erreur de connexion: ${err.message}`);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Terminer la session avec gestion améliorée des erreurs
  const killSession = async (token) => {
    const sessionToKill = token || sessionToken;
    if (!sessionToKill) return;

    try {
      await axios.get(
        `${apiConfig.url}/apirest.php/killSession`,
        {
          headers: {
            'Session-Token': sessionToKill,
            'Content-Type': 'application/json',
            'App-Token': apiConfig.app_token
          },
          timeout: KILL_SESSION_TIMEOUT
        }
      );
      setSessionToken(null);
    } catch (err) {
      console.error('Erreur lors de la fermeture de la session:', err.message);
      // Ne pas lancer d'erreur, juste nettoyer le token côté client
      setSessionToken(null);
    }
  };

  // Récupérer tous les ordinateurs
  const getAllComputers = async (token) => {
    setLoading(true);
    const activeToken = token || sessionToken;

    if (!activeToken) {
      throw new Error('Session non initialisée');
    }

    try {
      // Récupérer la liste des ordinateurs avec une taille de page réduite
      const response = await retryRequest(() => axios.get(
        `${apiConfig.url}/apirest.php/Computer/?expand_dropdowns=true&range=0-500`,
        {
          headers: {
            'Session-Token': activeToken,
            'Content-Type': 'application/json',
            'App-Token': apiConfig.app_token
          },
          timeout: REQUEST_TIMEOUT
        }
      ));

      // Vérifier si la réponse est valide
      if (response.status !== 200) {
        throw new Error('Erreur lors de la récupération des ordinateurs');
      }

      return response.data;
    } catch (err) {
      setError(`Erreur lors de la récupération: ${err.message}`);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Récupérer les détails d'un ordinateur avec timeouts améliorés
  const getComputerDetails = async (computerId, token) => {
    const activeToken = token || sessionToken;

    if (!activeToken) {
      throw new Error('Session non initialisée');
    }

    try {
      // Headers pour les requêtes
      const headers = {
        'Session-Token': activeToken,
        'Content-Type': 'application/json',
        'App-Token': apiConfig.app_token
      };

      // Récupérer les informations de base de l'ordinateur
      const computerResponse = await retryRequest(() => axios.get(
        `${apiConfig.url}/apirest.php/Computer/${computerId}?expand_dropdowns=true`,
        { headers, timeout: REQUEST_TIMEOUT }
      ));

      if (computerResponse.status !== 200) {
        throw new Error(`Erreur lors de la récupération de l'ordinateur ${computerId}`);
      }

      const computerData = computerResponse.data;

      // Fonction améliorée pour faire une requête avec gestion d'erreur et retry
      const safeRequest = async (url, entityType) => {
        try {
          const response = await retryRequest(() => axios.get(url, {
            headers,
            timeout: REQUEST_TIMEOUT
          }), 2);
          return response.status === 200 ? response.data : [];
        } catch (err) {
          console.warn(`Erreur lors de la récupération des ${entityType} pour l'ordinateur ${computerId}: ${err.message}`);
          return [];
        }
      };

      // Récupération séquentielle des données avec description dans les logs pour faciliter le debug
      computerData.networkports = await safeRequest(
        `${apiConfig.url}/apirest.php/Computer/${computerId}/NetworkPort?expand_dropdowns=true`,
        'ports réseau'
      );

      computerData.processors = await safeRequest(
        `${apiConfig.url}/apirest.php/Computer/${computerId}/Item_DeviceProcessor?expand_dropdowns=true`,
        'processeurs'
      );

      computerData.memory_modules = await safeRequest(
        `${apiConfig.url}/apirest.php/Computer/${computerId}/Item_DeviceMemory?expand_dropdowns=true`,
        'modules mémoire'
      );

      computerData.hard_drives = await safeRequest(
        `${apiConfig.url}/apirest.php/Computer/${computerId}/Item_DeviceHardDrive?expand_dropdowns=true`,
        'disques durs'
      );

      return computerData;
    } catch (err) {
      console.error(`Erreur lors de la récupération des détails de l'ordinateur ${computerId}: ${err.message}`);
      // Retourner un objet partiel avec indication d'erreur
      return { id: computerId, error: err.message, partial: true };
    }
  };

  // Extraire l'adresse MAC avec gestion améliorée des valeurs nulles
  const getMacAddress = (computer) => {
    if (!computer) return 'N/A';

    if (computer.networkports && Array.isArray(computer.networkports) && computer.networkports.length > 0) {
      for (const port of computer.networkports) {
        if (port && port.mac && port.mac.trim() !== '') {
          return port.mac;
        }
      }
    }
    return 'N/A';
  };

  // Extraire les informations du processeur avec gestion améliorée
  const getProcessorInfo = (computer) => {
    if (!computer) return 'N/A';
    if (computer.partial) return 'Information partielle';

    if (computer.processors && Array.isArray(computer.processors) && computer.processors.length > 0) {
      const processor = computer.processors[0];
      if (processor && processor.deviceprocessors_id) {
        // Vérifier si c'est une chaîne vide ou null
        return processor.deviceprocessors_id.trim() !== '' ? processor.deviceprocessors_id : 'N/A';
      }

      // Tenter d'obtenir le nom du processeur depuis d'autres propriétés
      if (processor.designation) return processor.designation;
      if (processor.frequency) return `Processeur ${processor.frequency} MHz`;
    }
    return 'N/A';
  };

  // Extraire les informations de la mémoire avec gestion améliorée
  const getMemoryInfo = (computer) => {
    if (!computer) return { totalRam: 0, memoryType: 'N/A' };
    if (computer.partial) return { totalRam: 0, memoryType: 'Information partielle' };

    let totalRam = 0;
    const memoryTypes = new Set();

    if (computer.memory_modules && Array.isArray(computer.memory_modules) && computer.memory_modules.length > 0) {
      for (const module of computer.memory_modules) {
        if (module && module.size) {
          try {
            // Nettoyer la valeur avant conversion
            const sizeValue = String(module.size).replace(/[^\d.]/g, '');
            const parsedSize = parseFloat(sizeValue);
            if (!isNaN(parsedSize)) {
              totalRam += parsedSize;
            }
          } catch (e) {
            // Ignorer les erreurs de parsing
          }
        }

        if (module && module.devicememories_id && module.devicememories_id.trim() !== '') {
          memoryTypes.add(module.devicememories_id);
        } else if (module && module.designation && module.designation.trim() !== '') {
          memoryTypes.add(module.designation);
        }
      }
    }

    const memoryType = Array.from(memoryTypes).sort().join(' - ');
    return {
      totalRam: totalRam > 0 ? totalRam : 0,
      memoryType: memoryType || 'N/A'
    };
  };

  // Calculer l'espace disque total avec gestion améliorée
  const getTotalDiskSpace = (computer) => {
    if (!computer) return 0;
    if (computer.partial) return 0;

    let totalSpace = 0;

    if (computer.hard_drives && Array.isArray(computer.hard_drives) && computer.hard_drives.length > 0) {
      for (const drive of computer.hard_drives) {
        if (drive && drive.capacity) {
          try {
            // Nettoyer la valeur avant conversion
            const capacityValue = String(drive.capacity).replace(/[^\d.]/g, '');
            const parsedCapacity = parseFloat(capacityValue);
            if (!isNaN(parsedCapacity)) {
              totalSpace += parsedCapacity;
            }
          } catch (e) {
            // Ignorer les erreurs de parsing
          }
        }
      }
    }

    return totalSpace;
  };

  // Récupérer tous les moniteurs
  const getAllMonitors = async (token) => {
    setLoading(true);
    const activeToken = token || sessionToken;

    if (!activeToken) {
      throw new Error('Session non initialisée');
    }

    try {
      const response = await retryRequest(() => axios.get(
        `${apiConfig.url}/apirest.php/Monitor/?expand_dropdowns=true&range=0-500`,
        {
          headers: {
            'Session-Token': activeToken,
            'Content-Type': 'application/json',
            'App-Token': apiConfig.app_token
          },
          timeout: REQUEST_TIMEOUT
        }
      ));

      if (response.status !== 200) {
        throw new Error('Erreur lors de la récupération des moniteurs');
      }

      return response.data;
    } catch (err) {
      setError(`Erreur lors de la récupération des moniteurs: ${err.message}`);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Récupérer les détails d'un moniteur spécifique
  const getMonitorDetails = async (monitorId, token) => {
    const activeToken = token || sessionToken;

    if (!activeToken) {
      throw new Error('Session non initialisée');
    }

    try {
      const headers = {
        'Session-Token': activeToken,
        'Content-Type': 'application/json',
        'App-Token': apiConfig.app_token
      };

      const monitorResponse = await retryRequest(() => axios.get(
        `${apiConfig.url}/apirest.php/Monitor/${monitorId}?expand_dropdowns=true`,
        { headers, timeout: REQUEST_TIMEOUT }
      ));

      if (monitorResponse.status !== 200) {
        throw new Error(`Erreur lors de la récupération du moniteur ${monitorId}`);
      }

      return monitorResponse.data;
    } catch (err) {
      console.error(`Erreur lors de la récupération des détails du moniteur ${monitorId}: ${err.message}`);
      return { id: monitorId, error: err.message, partial: true };
    }
  };


  // Récupérer tous les équipements réseau
  const getAllNetworkEquipment = async (token) => {
    setLoading(true);
    const activeToken = token || sessionToken;

    if (!activeToken) {
      throw new Error('Session non initialisée');
    }

    try {
      const response = await retryRequest(() => axios.get(
        `${apiConfig.url}/apirest.php/NetworkEquipment/?expand_dropdowns=true&range=0-500`,
        {
          headers: {
            'Session-Token': activeToken,
            'Content-Type': 'application/json',
            'App-Token': apiConfig.app_token
          },
          timeout: REQUEST_TIMEOUT
        }
      ));

      if (response.status !== 200) {
        throw new Error('Erreur lors de la récupération des équipements réseau');
      }

      return response.data;
    } catch (err) {
      setError(`Erreur lors de la récupération des équipements réseau: ${err.message}`);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Récupérer les détails d'un équipement réseau spécifique
  const getNetworkEquipmentDetails = async (equipmentId, token) => {
    const activeToken = token || sessionToken;

    if (!activeToken) {
      throw new Error('Session non initialisée');
    }

    try {
      const headers = {
        'Session-Token': activeToken,
        'Content-Type': 'application/json',
        'App-Token': apiConfig.app_token
      };

      // Récupérer les informations de base de l'équipement
      const equipmentResponse = await retryRequest(() => axios.get(
        `${apiConfig.url}/apirest.php/NetworkEquipment/${equipmentId}?expand_dropdowns=true`,
        { headers, timeout: REQUEST_TIMEOUT }
      ));

      if (equipmentResponse.status !== 200) {
        throw new Error(`Erreur lors de la récupération de l'équipement réseau ${equipmentId}`);
      }

      const equipmentData = equipmentResponse.data;

      // Fonction pour les requêtes sécurisées
      const safeRequest = async (url, entityType) => {
        try {
          const response = await retryRequest(() => axios.get(url, {
            headers,
            timeout: REQUEST_TIMEOUT
          }), 2);
          return response.status === 200 ? response.data : [];
        } catch (err) {
          console.warn(`Erreur lors de la récupération des ${entityType} pour l'équipement ${equipmentId}: ${err.message}`);
          return [];
        }
      };

      // Récupérer les informations des ports réseau
      equipmentData.networkports = await safeRequest(
        `${apiConfig.url}/apirest.php/NetworkEquipment/${equipmentId}/NetworkPort?expand_dropdowns=true`,
        'ports réseau'
      );

      // Récupérer les informations du firmware
      equipmentData.firmwares = await safeRequest(
        `${apiConfig.url}/apirest.php/NetworkEquipment/${equipmentId}/Item_DeviceFirmware?expand_dropdowns=true`,
        'firmwares'
      );

      return equipmentData;
    } catch (err) {
      console.error(`Erreur lors de la récupération des détails de l'équipement réseau ${equipmentId}: ${err.message}`);
      return { id: equipmentId, error: err.message, partial: true };
    }
  };

  // Extraire la version du firmware
  const getFirmwareVersion = (equipment) => {
    if (!equipment || equipment.partial) return 'N/A';

    if (equipment.firmwares && Array.isArray(equipment.firmwares) && equipment.firmwares.length > 0) {
      const firmware = equipment.firmwares[0];
      if (firmware && firmware.version) {
        return firmware.version.trim() || 'N/A';
      }
    }
    return 'N/A';
  };

  // Formater les informations de l'équipement réseau
  const formatNetworkEquipmentInfo = (equipment) => {
    if (!equipment) return null;

    return {
      nom: equipment.name || 'N/A',
      entite: formatEntityName(equipment.entities_id),
      statut: formatEntityName(equipment.states_id),
      fabricant: formatEntityName(equipment.manufacturers_id),
      lieu: formatEntityName(equipment.locations_id),
      type: formatEntityName(equipment.networkequipmenttypes_id),
      modele: formatEntityName(equipment.networkequipmentmodels_id),
      firmware: getFirmwareVersion(equipment),
      derniere_modification: equipment.date_mod || 'N/A',
      numero_serie: equipment.serial || 'N/A',
      numero_inventaire: equipment.otherserial || 'N/A',
      memoire: equipment.ram ? `${equipment.ram} MB` : 'N/A',
      taille_disque: equipment.storage_size ? `${equipment.storage_size} GB` : 'N/A'
    };
  };


  //Récuperer tous les périphériques
  const getAllPeripheral = async (token) => {
    setLoading(true);
    const activeToken = token || sessionToken;

    if (!activeToken) {
      throw new Error("Session non initialisée");
    }

    try {
      const response = await retryRequest(() => axios.get(
        `${apiConfig.url}/apirest.php/Peripheral/?expand_dropdowns=true&range=0-500`,
        {
          headers: {
            'Session-Token': activeToken,
            'Content-Type': 'application/json',
            'App-Token': apiConfig.app_token
          },
          timeout: REQUEST_TIMEOUT,
          // Accepter les réponses partielles
          validateStatus: (status) => {
            return status === 200 || status === 206;
          }
        }
      ));

      // Vérifier si nous avons une réponse valide (200 ou 206)
      if (!response || ![200, 206].includes(response.status)) {
        throw new Error('Erreur lors de la récupération des périphériques');
      }

      // Vérifier si les données sont valides
      if (!response.data) {
        throw new Error('Données de périphériques invalides');
      }

      // Formater les données avant de les retourner
      const formattedData = Array.isArray(response.data) ? response.data.map(peripheral => ({
        ...peripheral,
        name: formatEntityName(peripheral.name),
        entities_id: formatEntityName(peripheral.entities_id),
        states_id: formatEntityName(peripheral.states_id),
        manufacturers_id: formatEntityName(peripheral.manufacturers_id),
        locations_id: formatEntityName(peripheral.locations_id),
        peripheraltypes_id: formatEntityName(peripheral.peripheraltypes_id),
        peripheralmodels_id: formatEntityName(peripheral.peripheralmodels_id),
        contact: formatEntityName(peripheral.contact),
        date_mod: peripheral.date_mod || 'N/A'
      })) : [];

      return formattedData;

    } catch (err) {
      console.error('Erreur détaillée:', err);
      setError(`Erreur lors de la récupération des périphériques: ${err.message}`);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const retryRequestWithProgressiveTimeout = async (requestFn, maxRetries = 3) => {
    let lastError;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const currentTimeout = Math.min(INITIAL_TIMEOUT + (attempt * TIMEOUT_INCREMENT), MAX_TIMEOUT);
      try {
        console.log(`Tentative ${attempt + 1}/${maxRetries} avec timeout de ${currentTimeout}ms`);
        return await requestFn(currentTimeout);
      } catch (err) {
        lastError = err;
        const isTimeout = err.code === 'ECONNABORTED';
        console.warn(
          `Tentative ${attempt + 1}/${maxRetries} échouée${isTimeout ? ' (timeout)' : ''}, ` +
          `nouvelle tentative dans ${RETRY_DELAY}ms`,
          err.message
        );
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      }
    }
    throw lastError;
  };

  const getPeripherieDetails = async (peripheralId, token) => {
    const activeToken = token || sessionToken;

    if (!activeToken) {
      throw new Error('Session non initialisée');
    }

    try {
      const headers = {
        'Session-Token': activeToken,
        'Content-Type': 'application/json',
        'App-Token': apiConfig.app_token
      };

      const makeRequest = (timeout) => axios.get(
        `${apiConfig.url}/apirest.php/Peripheral/${peripheralId}?expand_dropdowns=true`,
        {
          headers,
          timeout,
          // Accepter les réponses partielles
          validateStatus: (status) => status >= 200 && status < 300
        }
      );

      const peripheralResponse = await retryRequestWithProgressiveTimeout(
        (timeout) => makeRequest(timeout),
        3
      );

      if (!peripheralResponse || !peripheralResponse.data) {
        throw new Error(`Données invalides pour le périphérique ${peripheralId}`);
      }

      // Formater les données avec gestion des cas null/undefined
      return {
        ...peripheralResponse.data,
        name: formatEntityName(peripheralResponse.data.name),
        entities_id: formatEntityName(peripheralResponse.data.entities_id),
        states_id: formatEntityName(peripheralResponse.data.states_id),
        manufacturers_id: formatEntityName(peripheralResponse.data.manufacturers_id),
        locations_id: formatEntityName(peripheralResponse.data.locations_id),
        peripheraltypes_id: formatEntityName(peripheralResponse.data.peripheraltypes_id),
        peripheralmodels_id: formatEntityName(peripheralResponse.data.peripheralmodels_id),
        contact: formatEntityName(peripheralResponse.data.contact),
        date_mod: peripheralResponse.data.date_mod || 'N/A',
        _requestInfo: {
          attempts: peripheralResponse._attempts,
          finalTimeout: peripheralResponse.config.timeout
        }
      };

    } catch (err) {
      console.error(`Erreur lors de la récupération des détails du périphérique ${peripheralId}:`, {
        message: err.message,
        code: err.code,
        status: err.response?.status
      });

      // Retourner un objet d'erreur structuré
      return {
        id: peripheralId,
        error: err.message,
        errorCode: err.code,
        statusCode: err.response?.status,
        partial: true,
        lastAttemptTimeout: err.config?.timeout
      };
    }
  };


  // Récupérer toutes les imprimantes
  const getAllPrinters = async (token) => {
    setLoading(true);
    
    if (!token) {
      throw new Error("Session non initialisée");
    }
  
    try {
      // 1. Récupérer d'abord toutes les imprimantes
      const printersResponse = await retryRequest(() => axios.get(
        `${apiConfig.url}/apirest.php/Printer/?expand_dropdowns=true&range=0-500`,
        {
          headers: {
            'Session-Token': token,
            'Content-Type': 'application/json',
            'App-Token': apiConfig.app_token
          },
          timeout: REQUEST_TIMEOUT,
          validateStatus: (status) => {
            return status === 200 || status === 206;
          }
        }
      ));
  
      if (!printersResponse || ![200, 206].includes(printersResponse.status)) {
        throw new Error('Erreur lors de la récupération des imprimantes');
      }
  
      // 2. Pour chaque imprimante, récupérer ses cartouches
      const printersWithCartridges = await Promise.all(printersResponse.data.map(async (printer) => {
        try {
          // Récupérer la relation cartouches-imprimante
          const cartridgeItemsResponse = await axios.get(
            `${apiConfig.url}/apirest.php/Printer/${printer.id}/CartridgeItem?expand_dropdowns=true`,
            {
              headers: {
                'Session-Token': token,
                'Content-Type': 'application/json',
                'App-Token': apiConfig.app_token
              },
              timeout: REQUEST_TIMEOUT
            }
          );
  
          // Pour chaque relation, récupérer les détails de la cartouche
          const cartridges = await Promise.all(
            cartridgeItemsResponse.data.map(async (item) => {
              try {
                const cartridgeStateResponse = await axios.get(
                  `${apiConfig.url}/apirest.php/CartridgeItem/${item.cartridgeitems_id}?expand_dropdowns=true`,
                  {
                    headers: {
                      'Session-Token': token,
                      'Content-Type': 'application/json',
                      'App-Token': apiConfig.app_token
                    },
                    timeout: REQUEST_TIMEOUT
                  }
                );
  
                return {
                  id: cartridgeStateResponse.data.id,
                  name: cartridgeStateResponse.data.name || 'Cartouche sans nom',
                  state: item.state || 'new',
                  date_use: item.date_use,
                  date_out: item.date_out
                };
              } catch (error) {
                console.error(`Erreur pour la cartouche ${item.cartridgeitems_id}:`, error);
                return null;
              }
            })
          );
  
          // Filtrer les cartouches nulles
          const validCartridges = cartridges.filter(c => c !== null);
  
          return {
            ...printer,
            name: formatEntityName(printer.name),
            entities_id: formatEntityName(printer.entities_id),
            states_id: formatEntityName(printer.states_id),
            manufacturers_id: formatEntityName(printer.manufacturers_id),
            locations_id: formatEntityName(printer.locations_id),
            printertypes_id: formatEntityName(printer.printertypes_id),
            printermodels_id: formatEntityName(printer.printermodels_id),
            serial: printer.serial || 'N/A',
            date_mod: printer.date_mod || 'N/A',
            otherserial: printer.otherserial || 'N/A',
            have_cartridge: validCartridges.length > 0,
            cartridges: validCartridges,
            cartridge_summary: {
              total: validCartridges.length,
              utilisees: validCartridges.filter(c => c.state === 'used').length,
              usagees: validCartridges.filter(c => c.state === 'worn').length
            }
          };
        } catch (error) {
          console.error(`Erreur lors de la récupération des cartouches pour l'imprimante ${printer.id}:`, error);
          return {
            ...printer,
            have_cartridge: false,
            cartridges: [],
            cartridge_summary: {
              total: 0,
              utilisees: 0,
              usagees: 0
            }
          };
        }
      }));
  
      return printersWithCartridges;
  
    } catch (err) {
      console.error('Erreur détaillée:', err);
      setError(`Erreur lors de la récupération des imprimantes: ${err.message}`);
      throw err;
    } finally {
      setLoading(false);
    }
  };
  
  const getPrinterDetails = async (printerId, token) => {
    if (!token) {
      throw new Error('Session non initialisée');
    }
  
    try {
      const headers = {
        'Session-Token': token,
        'Content-Type': 'application/json',
        'App-Token': apiConfig.app_token
      };
  
      // 1. Récupérer les détails de l'imprimante
      const printerResponse = await retryRequestWithProgressiveTimeout(
        (timeout) => axios.get(
          `${apiConfig.url}/apirest.php/Printer/${printerId}?expand_dropdowns=true`,
          {
            headers,
            timeout,
            validateStatus: (status) => status >= 200 && status < 300
          }
        ),
        3
      );
  
      if (!printerResponse || !printerResponse.data) {
        throw new Error(`Données invalides pour l'imprimante ${printerId}`);
      }
  
      // 2. Récupérer la relation cartouches-imprimante
      const cartridgeItemsResponse = await axios.get(
        `${apiConfig.url}/apirest.php/Printer/${printerId}/CartridgeItem?expand_dropdowns=true`,
        { headers }
      );
  
      // 3. Pour chaque relation, récupérer les détails de la cartouche
      const cartridges = await Promise.all(
        cartridgeItemsResponse.data.map(async (item) => {
          try {
            const cartridgeStateResponse = await axios.get(
              `${apiConfig.url}/apirest.php/CartridgeItem/${item.cartridgeitems_id}?expand_dropdowns=true`,
              { headers }
            );
  
            return {
              id: cartridgeStateResponse.data.id,
              name: cartridgeStateResponse.data.name || 'Cartouche sans nom',
              state: item.state || 'new',
              date_use: item.date_use,
              date_out: item.date_out
            };
          } catch (error) {
            console.error(`Erreur pour la cartouche ${item.cartridgeitems_id}:`, error);
            return null;
          }
        })
      );
  
      // Filtrer les cartouches nulles
      const validCartridges = cartridges.filter(c => c !== null);
  
      return {
        ...printerResponse.data,
        name: formatEntityName(printerResponse.data.name),
        entities_id: formatEntityName(printerResponse.data.entities_id),
        states_id: formatEntityName(printerResponse.data.states_id),
        manufacturers_id: formatEntityName(printerResponse.data.manufacturers_id),
        locations_id: formatEntityName(printerResponse.data.locations_id),
        printertypes_id: formatEntityName(printerResponse.data.printertypes_id),
        printermodels_id: formatEntityName(printerResponse.data.printermodels_id),
        serial: printerResponse.data.serial || 'N/A',
        date_mod: printerResponse.data.date_mod || 'N/A',
        otherserial: printerResponse.data.otherserial || 'N/A',
        have_cartridge: validCartridges.length > 0,
        cartridges: validCartridges,
        cartridge_summary: {
          total: validCartridges.length,
          utilisees: validCartridges.filter(c => c.state === 'used').length,
          usagees: validCartridges.filter(c => c.state === 'worn').length
        }
      };
  
    } catch (err) {
      console.error(`Erreur lors de la récupération des détails de l'imprimante ${printerId}:`, err);
      return {
        id: printerId,
        error: err.message,
        have_cartridge: false,
        cartridges: [],
        cartridge_summary: {
          total: 0,
          utilisees: 0,
          usagees: 0
        }
      };
    }
  };

  // Formatage des entités pour affichage correct
  const formatEntityName = (entity) => {
    if (!entity) return 'N/A';
    if (typeof entity === 'object' && entity.name) return entity.name;
    if (typeof entity === 'string' && entity.trim() !== '') return entity;
    return 'N/A';
  };

  return {
    loading,
    error,
    sessionToken,
    initSession,
    killSession,
    getAllComputers,
    getComputerDetails,
    getAllMonitors,
    getMonitorDetails,
    getAllNetworkEquipment,
    getNetworkEquipmentDetails,
    getAllPeripheral,
    getPeripherieDetails,
    getAllPrinters,       
    getPrinterDetails,   
    getFirmwareVersion,
    formatNetworkEquipmentInfo,
    getMacAddress,
    getProcessorInfo,
    getMemoryInfo,
    getTotalDiskSpace,
    formatEntityName
  };
};

export default useGlpiApi;