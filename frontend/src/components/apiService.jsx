// src/api/apiService.js
import client from '../../src/apolloClient';
import {
  GET_ALL_COMMANDES,
  GET_NON_LIVREE_COMMANDES,
  GET_ALL_LIVRAISON,
  GET_ALL_GROUPES,
  GET_ALL_MATERIELS,
  GET_ETAT_STOCK,
  GET_ALL_AFFECTATIONS,
  CREER_COMMANDE,
  MODIFIER_COMMANDE,
  SUPPRIMER_COMMANDE,
  CREER_LIVRAISON,
  CREER_GROUPE,
  MODIFIER_GROUPE,
  SUPPRIMER_GROUPE,
  CREER_MATERIEL,
  MODIFIER_MATERIEL,
  SUPPRIMER_MATERIEL,
} from './graphqlQueries'; 

/* ----------------------- API FUNCTIONS ----------------------- */

// Fonction pour obtenir toutes les commandes
const getAllCommandes = async () => {
  try {
    const response = await client.query({
      query: GET_ALL_COMMANDES,
      fetchPolicy: 'network-only' 
    });
    return response.data.allCommandes;
  } catch (error) {
    console.error("Erreur lors de la récupération des commandes :", error);
    throw error;
  }
};

// Fonction pour obtenir toutes les commandes non livrées
const getNonLivreeCommandes = async () => {
  try {
    const response = await client.query({
      query: GET_NON_LIVREE_COMMANDES,
      fetchPolicy: 'network-only' 
    });

    return response.data.commandesNonLivrees;
  } catch (error) {
    console.error("Erreur lors de la récupération des commandes non livrées :", error);
    throw error;
  }
};

const getLivraisons = async () => {
  try {
    const response = await client.query({
      query: GET_ALL_LIVRAISON,
      fetchPolicy: 'network-only' 
    });
    return response.data.allLivraisons;
  } catch (error) {
    console.error("Erreur lors de la récupération des livraisons :", error);
    throw error;
  }
};

// Fonction pour obtenir tous les groupes
const getAllGroupes = async () => {
  try {
    const response = await client.query({
      query: GET_ALL_GROUPES,
      fetchPolicy: 'network-only'
    });
    return response.data.allGroupes;
  } catch (error) {
    console.error("Erreur lors de la récupération des groupes :", error);
    throw error;
  }
};

// Fonction pour obtenir tous les matériels
const getAllMateriels = async () => {
  try {
    const response = await client.query({
      query: GET_ALL_MATERIELS,
      fetchPolicy: 'network-only'
    });
    return response.data.allMateriels;
  } catch (error) {
    console.error("Erreur lors de la récupération des matériels :", error);
    throw error;
  }
};

const getEtatStock = async () => {
  try {
    const response = await client.query({
      query: GET_ETAT_STOCK,
      fetchPolicy: 'network-only'
    });
    return response.data.allMateriels;
  } catch (error) {
    console.error("Erreur lors de la récupération des matériels :", error);
    throw error;
  }
};


// Fonction pour obtenir toutes les affectations
const getAllAffectations = async () => {
  try {
    const response = await client.query({
      query: GET_ALL_AFFECTATIONS,
      fetchPolicy: 'network-only'
    });
    return response.data.allAffectations;
  } catch (error) {
    console.error("Erreur lors de la récupération des affectations :", error);
    throw error;
  }
};

// Fonction pour créer une commande
const creerCommande = async (
  marque,
  modele,
  quantite,
  dateCommande,
  priorite,
  prevision,
  budget,
  groupe,
  image
) => {
  console.log('Données reçues:', {
    marque,
    modele,
    quantite,
    dateCommande,
    priorite,
    prevision,
    budget,
    groupe,
    image
  });

  // Vérification du fichier
  if (image) {
    console.log('Type de fichier:', image.type);
    console.log('Taille du fichier:', image.size);
  }

  try {
    const variables = {
      marque,
      modele,
      quantite: parseInt(quantite),
      dateCommande,
      priorite: priorite.charAt(0).toUpperCase() + priorite.slice(1).toLowerCase(),
      prevision,
      budget: parseFloat(budget),
      groupe,
      image: image || null // S'assurer que image est null si non défini
    };

    console.log('Variables de la mutation:', variables);

    const response = await client.mutate({
      mutation: CREER_COMMANDE,
      variables,
      context: {
        hasUpload: true
      },
      update: (cache, { data: { creerCommande } }) => {
        try {
          // Lire les données existantes du cache
          const existingData = cache.readQuery({
            query: GET_ALL_COMMANDES
          });

          if (existingData && existingData.allCommandes) {
            // Créer un nouveau nœud pour la nouvelle commande
            const newCommandeNode = {
              __typename: 'CommandeNode',
              node: {
                ...creerCommande.commande,
                __typename: 'Commande'
              }
            };

            // Mettre à jour le cache
            cache.writeQuery({
              query: GET_ALL_COMMANDES,
              data: {
                allCommandes: {
                  __typename: 'CommandeNodeConnection',
                  edges: [
                    newCommandeNode,
                    ...existingData.allCommandes.edges
                  ]
                }
              }
            });
          }
        } catch (error) {
          console.error("Erreur lors de la mise à jour du cache:", error);
          // Ne pas throw l'erreur pour ne pas bloquer la mutation
        }
      },
      refetchQueries: [
        { query: GET_ALL_COMMANDES },
        { query: GET_ALL_MATERIELS }
      ]
    });

    console.log('Réponse de la mutation:', response);
    return response.data.creerCommande;

  } catch (error) {
    console.error("Erreur détaillée:", {
      message: error.message,
      networkError: error.networkError,
      graphQLErrors: error.graphQLErrors,
    });

    // Gestion spécifique des erreurs GraphQL
    if (error.graphQLErrors) {
      error.graphQLErrors.forEach(({ message, locations, path }) => {
        console.error(
          `[GraphQL error]: Message: ${message}, Location: ${JSON.stringify(locations)}, Path: ${path}`
        );
      });
    }

    // Gestion des erreurs réseau
    if (error.networkError) {
      console.error('[Network error]:', error.networkError);
    }

    throw error;
  }
};



// Fonction pour modifier une commande
const modifierCommande = async (id, budget, marque, modele, prevision, priorite, quantite, groupe, dateCommande) => {
  try {
    if (!id) {
      throw new Error('ID de commande requis');
    }

    const response = await client.mutate({
      mutation: MODIFIER_COMMANDE,
      variables: {
        id: parseInt(id),
        marque,
        modele,
        quantite: parseInt(quantite),
        dateCommande,
        priorite: priorite.charAt(0).toUpperCase() + priorite.slice(1).toLowerCase(),
        prevision,
        budget,
        groupe,
      },
      update: (cache, { data: { modifierCommande } }) => {
        try {
          // Lire les données existantes du cache
          const existingData = cache.readQuery({
            query: GET_NON_LIVREE_COMMANDES
          });

          if (existingData) {
            // Mettre à jour la commande modifiée dans le cache
            const updatedEdges = existingData.commandesNonLivrees.edges.map(edge => {
              if (edge.node.IDCom === id) {
                return {
                  ...edge,
                  node: {
                    ...modifierCommande.commande,
                    __typename: 'Commande'
                  }
                };
              }
              return edge;
            });

            // Écrire les données mises à jour dans le cache
            cache.writeQuery({
              query: GET_ALL_COMMANDES,
              data: {
                allCommandes: {
                  __typename: 'CommandeNodeConnection',
                  edges: updatedEdges
                }
              }
            });
          }
        } catch (error) {
          console.error("Erreur lors de la mise à jour du cache:", error);
        }
      },
      refetchQueries: [
        { query: GET_ALL_COMMANDES },
        { query: GET_ALL_MATERIELS }
      ]
    });

    return response.data.modifierCommande;
  } catch (error) {
    console.error("Erreur lors de la modification de la commande:", error);
    throw error;
  }
};

// Fonction pour supprimer une commande
const supprimerCommande = async (id) => {
  try {
    if (!id) {
      throw new Error('ID de commande requis');
    }

    const response = await client.mutate({
      mutation: SUPPRIMER_COMMANDE,
      variables: { id },
      update: (cache, { data: { supprimerCommande } }) => {
        try {
          // Lire les données existantes du cache
          const existingData = cache.readQuery({
            query: GET_NON_LIVREE_COMMANDES
          });

          if (existingData && supprimerCommande.success) {
            // Filtrer la commande supprimée
            const updatedEdges = existingData.commandesNonLivrees.edges.filter(
              edge => edge.node.IDCom !== id
            );

            // Mettre à jour le cache sans la commande supprimée
            cache.writeQuery({
              query: GET_NON_LIVREE_COMMANDES,
              data: {
                commandesNonLivrees: {
                  __typename: 'CommandeNodeConnection',
                  edges: updatedEdges
                }
              }
            });
          }
        } catch (error) {
          console.error("Erreur lors de la mise à jour du cache:", error);
        }
      },
      refetchQueries: [
        { query: GET_ALL_COMMANDES },
        { query: GET_ALL_MATERIELS }
      ]
    });

    return response.data.supprimerCommande;
  } catch (error) {
    console.error("Erreur lors de la suppression de la commande :", error);
    if (error.graphQLErrors) {
      error.graphQLErrors.forEach(({ message }) => {
        console.error("GraphQL Error:", message);
      });
    }
    throw error;
  }
};

// Fonction pour créer une livraison
// Fonction pour créer une livraison
const creerLivraison = async (formData) => {
  try {
    const variables = {
      idCom: formData.id_com || "Inconnu",
      dateLivraison: formData.date_livraison,
      fournisseur: formData.fournisseur || "Inconnu",
      garantie: formData.garantie > 0 ? `${formData.garantie} ans` : "Aucun",
      lotSn: formData.lot_sn || "",
      quantiteLivre: parseInt(formData.quantite_livre) || 0,
      prixUnit: parseFloat(formData.prix_unit) > 0 ? parseFloat(formData.prix_unit) : 1,
      reduction: formData.reduction > 0 ? `${formData.reduction}%` : "0%",
      marque: formData.marque,
      modele: formData.modele,
      destinataire: formData.destination,
      prixTotal: parseFloat(formData.prix_total) > 0 ? parseFloat(formData.prix_total) : 1
    };

    const response = await client.mutate({
      mutation: CREER_LIVRAISON,
      variables: variables,
      update: (cache, { data: { creerLivraison } }) => {
        try {
          // Lire les données existantes du cache pour les commandes
          const allCommandesCache = cache.readQuery({ query: GET_ALL_COMMANDES });
          if (allCommandesCache) {
            const updatedEdges = allCommandesCache.allCommandes.edges.map(edge => {
              if (edge.node.IDCom === variables.idCom) {
                return {
                  ...edge,
                  node: {
                    ...edge.node,
                    livraisons: [
                      ...(edge.node.livraisons || []),
                      {
                        __typename: 'Livraison',
                        ...creerLivraison.livraison
                      }
                    ]
                  }
                };
              }
              return edge;
            });

            // Mettre à jour le cache des commandes
            cache.writeQuery({
              query: GET_ALL_COMMANDES,
              data: {
                allCommandes: {
                  __typename: 'CommandeNodeConnection',
                  edges: updatedEdges
                }
              }
            });
          }

          // Mettre à jour le cache des commandes non livrées
          const nonLivreesCache = cache.readQuery({ query: GET_NON_LIVREE_COMMANDES });
          if (nonLivreesCache) {
            const updatedNonLivreesEdges = nonLivreesCache.commandesNonLivrees.edges.filter(
              edge => edge.node.IDCom !== variables.idCom
            );

            // Réécrire le cache sans la commande supprimée (si nécessaire)
            cache.writeQuery({
              query: GET_NON_LIVREE_COMMANDES,
              data: {
                commandesNonLivrees: {
                  __typename: 'CommandeNodeConnection',
                  edges: updatedNonLivreesEdges
                }
              }
            });
          }
        } catch (error) {
          console.error("Erreur lors de la mise à jour du cache:", error);
        }
      },
      refetchQueries: [
        { query: GET_ALL_COMMANDES },
        { query: GET_ALL_MATERIELS },
        { query: GET_NON_LIVREE_COMMANDES }
      ]
    });

    return response.data.creerLivraison.livraison;
  } catch (error) {
    console.error("Erreur lors de la création de la livraison :", error);

    // Detailed error logging
    if (error.networkError) {
      console.error("Network error details:", error.networkError);
    }

    if (error.graphQLErrors) {
      error.graphQLErrors.forEach(({ message, locations, path }) => {
        console.error("GraphQL error:", {
          message,
          locations,
          path
        });
      });
    }

    throw error;
  }
};



// Fonction pour créer un groupe
const creerGroupe = async (formData) => {
  try {
    const response = await client.mutate({
      mutation: CREER_GROUPE,
      variables: {
        nom: formData.NomGrp, 
        description: formData.Description
      }
    });
    return response.data.creerGroupe; 
  } catch (error) {
    console.error("Erreur lors de la création du groupe :", error);


    if (error.graphQLErrors) {
      error.graphQLErrors.forEach(({ message }) => {
        console.error("Erreur GraphQL:", message);
      });
    }

    if (error.networkError) {
      console.error("Erreur réseau:", error.networkError);
    }

    throw error;
  }
};

// Fonction pour modifier un groupe
const modifierGroupe = async (id, formData) => {
  try {
    const response = await client.mutate({
      mutation: MODIFIER_GROUPE,
      variables: {
        id,
        nom: formData.NomGrp, 
        description: formData.Description
      }
    });
    return response.data.modifierGroupe; 
  } catch (error) {
    console.error("Erreur lors de la modification du groupe :", error);


    if (error.graphQLErrors) {
      error.graphQLErrors.forEach(({ message }) => {
        console.error("Erreur GraphQL:", message);
      });
    }

    if (error.networkError) {
      console.error("Erreur réseau:", error.networkError);
    }

    throw error;
  }
};


// Fonction pour supprimer un groupe
const supprimerGroupe = async (id) => {
  try {
    const response = await client.mutate({
      mutation: SUPPRIMER_GROUPE,
      variables: {
        id
      }
    });
    return response.data.supprimerGroupe; 
  } catch (error) {
    console.error("Erreur lors de la suppression du groupe :", error);


    if (error.graphQLErrors) {
      error.graphQLErrors.forEach(({ message }) => {
        console.error("Erreur GraphQL:", message);
      });
    }

    if (error.networkError) {
      console.error("Erreur réseau:", error.networkError);
    }

    throw error;
  }
};

const creerMateriel = async (formData) => {
  const variables = {
    modele: formData.modele,
    marque: formData.marque,
    etat: formData.etat,
    numeroSerie: formData.numeroSerie,
    prixAchat: parseFloat(formData.prixAchat) || 0,
    status: formData.status,
    dateAchat: formData.dateAchat,
    idGrp: formData.idGrp,
    localisation: formData.localisation
  };

  try {
    const response = await client.mutate({
      mutation: CREER_MATERIEL,
      variables: variables,
      update: (cache, { data: { creerMateriel } }) => {
        try {
          // Mise à jour du cache des matériels
          const existingMateriels = cache.readQuery({
            query: GET_ALL_MATERIELS
          });

          if (existingMateriels && existingMateriels.allMateriels) {
            const updatedMaterielEdges = existingMateriels.allMateriels.edges.map(edge => {
              if (edge.node.id === formData.id) {
                return {
                  ...edge,
                  node: {
                    ...edge.node,
                    __typename: 'MaterielType',
                    status: formData.status,
                    prixAchat: parseFloat(formData.prixAchat),
                    numeroSerie: formData.numeroSerie,
                    modele: formData.modele,
                    marque: formData.marque,
                    dateAchat: formData.dateAchat,
                    etat: formData.etat,
                    idGrp: formData.idGrp,
                    localisation: formData.localisation,
                  }
                };
              }
              return edge;
            });

            cache.writeQuery({
              query: GET_ALL_MATERIELS,
              data: {
                allMateriels: {
                  __typename: 'MaterielTypeConnection',
                  edges: updatedMaterielEdges
                }
              }
            });
          }

          // Mise à jour du cache des groupes
          const existingGroupes = cache.readQuery({
            query: GET_ALL_GROUPES
          });

          if (existingGroupes && existingGroupes.allGroupes) {
            const oldGroupId = existingMateriels.allMateriels.edges
              .find(edge => edge.node.id === formData.id)?.node.idGrp?.IDGrp;

            const updatedGroupeEdges = existingGroupes.allGroupes.edges.map(edge => {
              if (edge.node.IDGrp === formData.idGrp.IDGrp) {
                const existingMateriels = edge.node.materiels || [];
                const materielExists = existingMateriels.some(mat => mat.id === formData.id);

                return {
                  ...edge,
                  node: {
                    ...edge.node,
                    __typename: 'GroupeType',
                    materiels: materielExists ? existingMateriels : [
                      ...existingMateriels,
                      {
                        __typename: 'MaterielType',
                        id: formData.id,
                        status: formData.status,
                        prixAchat: parseFloat(formData.prixAchat),
                        numeroSerie: formData.numeroSerie,
                        modele: formData.modele,
                        marque: formData.marque,
                        dateAchat: formData.dateAchat,
                        etat: formData.etat,
                        idGrp: formData.idGrp,
                        localisation: formData.localisation,
                      }
                    ]
                  }
                };
              }

              // Si c'est l'ancien groupe du matériel, retirer le matériel
              if (edge.node.IDGrp === oldGroupId && edge.node.materiels) {
                return {
                  ...edge,
                  node: {
                    ...edge.node,
                    __typename: 'GroupeType',
                    materiels: edge.node.materiels.filter(mat => mat.id !== formData.id)
                  }
                };
              }

              return edge;
            });

            cache.writeQuery({
              query: GET_ALL_GROUPES,
              data: {
                allGroupes: {
                  __typename: 'GroupeTypeConnection',
                  edges: updatedGroupeEdges
                }
              }
            });
          }

        } catch (error) {
          console.error("Erreur lors de la mise à jour du cache:", error);
        }
      },
    });

    return response.data.modifierMateriel;
  } catch (error) {
    console.error("Erreur lors de la modification du matériel :", error);
    throw error;
  }
}; 

const modifierMateriel = async (formData) => {
  const decodedId = atob(formData.id);
  const numericId = parseInt(decodedId.split(':')[1], 10);
  console.log ('id numerique:' ,numericId);

  const variables = {
    id: numericId,
    modele: formData.modele,
    marque: formData.marque,
    etat: formData.etat,
    numeroSerie: formData.numeroSerie,
    prixAchat: parseFloat(formData.prixAchat) || 0,
    status: formData.status,
    dateAchat: formData.dateAchat,
    idGrp: formData.idGrp,
    localisation: formData.localisation
  };

  try {
    const response = await client.mutate({
      mutation: MODIFIER_MATERIEL,
      variables: variables,
      update: (cache, { data: { modifierMateriel } }) => {
        try {
          // Mise à jour du cache des matériels
          const existingMateriels = cache.readQuery({
            query: GET_ALL_MATERIELS
          });

          if (existingMateriels && existingMateriels.allMateriels) {
            const updatedMaterielEdges = existingMateriels.allMateriels.edges.map(edge => {
              if (edge.node.id === formData.id) {
                return {
                  ...edge,
                  node: {
                    ...edge.node,
                    __typename: 'MaterielType',
                    status: formData.status,
                    prixAchat: parseFloat(formData.prixAchat),
                    numeroSerie: formData.numeroSerie,
                    modele: formData.modele,
                    marque: formData.marque,
                    dateAchat: formData.dateAchat,
                    etat: formData.etat,
                    idGrp: formData.idGrp,
                    localisation: formData.localisation,
                  }
                };
              }
              return edge;
            });

            cache.writeQuery({
              query: GET_ALL_MATERIELS,
              data: {
                allMateriels: {
                  __typename: 'MaterielTypeConnection',
                  edges: updatedMaterielEdges
                }
              }
            });
          }

          // Mise à jour du cache des groupes
          const existingGroupes = cache.readQuery({
            query: GET_ALL_GROUPES
          });

          if (existingGroupes && existingGroupes.allGroupes) {
            const oldGroupId = existingMateriels.allMateriels.edges
              .find(edge => edge.node.id === formData.id)?.node.idGrp?.IDGrp;

            const updatedGroupeEdges = existingGroupes.allGroupes.edges.map(edge => {
              if (edge.node.IDGrp === formData.idGrp.IDGrp) {
                const existingMateriels = edge.node.materiels || [];
                const materielExists = existingMateriels.some(mat => mat.id === formData.id);

                return {
                  ...edge,
                  node: {
                    ...edge.node,
                    __typename: 'GroupeType',
                    materiels: materielExists ? existingMateriels : [
                      ...existingMateriels,
                      {
                        __typename: 'MaterielType',
                        id: formData.id,
                        status: formData.status,
                        prixAchat: parseFloat(formData.prixAchat),
                        numeroSerie: formData.numeroSerie,
                        modele: formData.modele,
                        marque: formData.marque,
                        dateAchat: formData.dateAchat,
                        etat: formData.etat,
                        idGrp: formData.idGrp,
                        localisation: formData.localisation,
                      }
                    ]
                  }
                };
              }

              // Si c'est l'ancien groupe du matériel, retirer le matériel
              if (edge.node.IDGrp === oldGroupId && edge.node.materiels) {
                return {
                  ...edge,
                  node: {
                    ...edge.node,
                    __typename: 'GroupeType',
                    materiels: edge.node.materiels.filter(mat => mat.id !== formData.id)
                  }
                };
              }

              return edge;
            });

            cache.writeQuery({
              query: GET_ALL_GROUPES,
              data: {
                allGroupes: {
                  __typename: 'GroupeTypeConnection',
                  edges: updatedGroupeEdges
                }
              }
            });
          }

        } catch (error) {
          console.error("Erreur lors de la mise à jour du cache:", error);
        }
      },
    });

    return response.data.modifierMateriel;
  } catch (error) {
    console.error("Erreur lors de la modification du matériel :", error);
    throw error;
  }
};

const supprimerMateriel = async (numeroSerie) => {
  try {
    const response = await client.mutate({
      mutation: SUPPRIMER_MATERIEL,
      variables: {
        numeroSerie
      }
    });
    return response.data.supprimerMateriel; 
  } catch (error) {
    console.error("Erreur lors de la suppression du materiel :", error);


    if (error.graphQLErrors) {
      error.graphQLErrors.forEach(({ message }) => {
        console.error("Erreur GraphQL:", message);
      });
    }

    if (error.networkError) {
      console.error("Erreur réseau:", error.networkError);
    }

    throw error;
  }
};

/* ----------------------- EXPORTS ----------------------- */

export default {
  getAllCommandes,
  getNonLivreeCommandes,
  getLivraisons,
  getAllGroupes,
  getAllMateriels,
  getEtatStock,
  getAllAffectations,
  creerCommande,
  modifierCommande,
  supprimerCommande,
  creerLivraison,
  creerGroupe,
  modifierGroupe,
  supprimerGroupe,
  creerMateriel,
  modifierMateriel,
  supprimerMateriel,
};

