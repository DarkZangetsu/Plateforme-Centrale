import { gql } from '@apollo/client';

/* ----------------------- QUERIES ----------------------- */

export const GET_ALL_COMMANDES = gql`
  query GetAllCommandes {
    allCommandes {
      edges {
        node {
          Budget
          DateCommande
          Groupe {
            NomGrp
          }
          Image
          Marque
          Modele
          Prevision
          Priorite
          Quantite
          IDCom
        }
      }
    }
  }
`;

export const GET_NON_LIVREE_COMMANDES = gql`
  query GetNonLivreeCommandes {
    commandesNonLivrees {
      edges {
        node {
          totalLivraison
          quantiteRestante
          Budget
          DateCommande
          Groupe {
            NomGrp
          }
          Image
          Marque
          Modele
          Prevision
          Priorite
          Quantite
          IDCom
        }
      }
    }
  }
`;


export const GET_ALL_LIVRAISON = gql`
  query GetAllLivraisons {
    allLivraisons {
      edges {
        node {
          Modele
          Marque
          QuantiteLivre
          Destinataire {
            nom
            idDep {
              NomDep
            }
          }
          DateLivraison
          IDLiv
          IDCom {
            Groupe {
              NomGrp
            }
          }
        }
      }
    }
  }
`;

export const GET_ALL_GROUPES = gql`
  query GetAllGroupes {
    allGroupes {
      edges {
        node {
          NomGrp
          IDGrp
          Description
        }
      }
    }
  }
`;

export const GET_ALL_MATERIELS = gql`
  query GetAllMateriels {
    allMateriels {
      edges {
        node {
          id
          status
          prixAchat
          numeroSerie
          IMEI1
          IMEI2
          modele
          marque
          image
          idGrp {
            IDGrp
            NomGrp
          }
          dateAchat
          etat
          localisation
        }
      }
    }
  }
`;

export const GET_ETAT_STOCK = gql`
  query GetAllMateriels {
    allMateriels {
      edges {
        node {
          id
          status
          prixAchat
          numeroSerie
          IMEI1
          IMEI2
          modele
          marque
          image
          idGrp {
            IDGrp
            NomGrp
          }
          dateAchat
          etat
          localisation
          affectations {
            edges {
              node {
                IDAff
                DateAff
                DateRetour
                IDUser {
                  nom
                  idDep {
                    NomDep
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;

export const GET_ALL_AFFECTATIONS = gql`
  query GetAllAffectations {
    allAffectations {
      edges {
        node {
          DateAff
          DateRetour
          Description
          IDAff
          IDUser  {
            idUser 
            nom
            matricule
            poste
          }
          Materiel {
            numeroSerie
          }
        }
      }
    }
  }
`;

/* ----------------------- MUTATIONS ----------------------- */

export const CREER_COMMANDE = gql`
  mutation CreerCommande(
    $marque: String!
    $modele: String!
    $quantite: Int!
    $dateCommande: Date!
    $priorite: String
    $prevision: String!
    $budget: Decimal
    $groupe: ID!
    $image: Upload
  ) {
    creerCommande(
      marque: $marque
      modele: $modele
      quantite: $quantite
      dateCommande: $dateCommande
      priorite: $priorite
      prevision: $prevision
      budget: $budget
      groupe: $groupe
      image: $image
    ) {
      commande {
        idCom
        dateCommande
        Marque
        Modele
        Quantite
        Priorite
        Prevision
        Budget
        Groupe {
          id
          NomGrp
        }
        Image
      }
      message
    }
  }
`;

export const MODIFIER_COMMANDE = gql`
  mutation ModifierCommande(
    $id: ID!
    $budget: Decimal
    $marque: String!
    $modele: String!
    $prevision: String!
    $priorite: String
    $quantite: Int!
    $groupe: ID!
    $dateCommande: Date!
  ) {
    modifierCommande(
      id: $id
      budget: $budget
      marque: $marque
      modele: $modele
      prevision: $prevision
      priorite: $priorite
      quantite: $quantite
      groupe: $groupe
      dateCommande: $dateCommande
    ) {
      commande {
        IDCom
        Budget
        Marque
        Modele
        Prevision
        Priorite
        Quantite
        dateCommande
        Groupe {
          IDGrp
          NomGrp
        }
      }
      message
    }
  }
`;

export const SUPPRIMER_COMMANDE = gql`
  mutation SupprimerCommande($id: ID!) {
    supprimerCommande(id: $id) {
      message
      success
    }
  }
`;

export const CREER_LIVRAISON = gql`
  mutation CreerLivraison(
    $idCom: ID!,
    $dateLivraison: Date!,
    $fournisseur: String!,
    $garantie: String!,
    $lotSn: String!,
    $quantiteLivre: Int!,
    $prixUnit: Decimal!,
    $reduction: String!,
    $marque: String!,
    $modele: String!,
    $destinataire: ID!,
    $prixTotal: Decimal!
  ) {
    creerLivraison(
      idCom: $idCom,
      dateLivraison: $dateLivraison,
      fournisseur: $fournisseur,
      garantie: $garantie,
      lotSn: $lotSn,
      quantiteLivre: $quantiteLivre,
      prixUnit: $prixUnit,
      reduction: $reduction,
      marque: $marque,
      modele: $modele,
      destinataire: $destinataire,
      prixTotal: $prixTotal
    ) {
      livraison {
        IDLiv
        DateLivraison
        Fournisseur
        QuantiteLivre
        PrixUnit
        Destinataire {
          nom
        }
      }
      message
    }
  }
`;

export const CREER_GROUPE = gql`
  mutation CreerGroupe($nom: String!, $description: String!) {
    creerGroupe(nom: $nom, description: $description) {
      groupe {
        NomGrp
        Description
      }
      message
    }
  }
`;

export const MODIFIER_GROUPE = gql`
  mutation modifierGroupe($id: ID!, $nom: String!, $description: String!) {
    modifierGroupe(id: $id, nom: $nom, description: $description) {
      groupe {
        NomGrp
        Description
      }
      message
    }
  }
`;

export const SUPPRIMER_GROUPE = gql`
  mutation supprimerGroupe($id: ID!) {
    supprimerGroupe(id: $id) {
        message
        success
    }
  }
`;

export const CREER_MATERIEL = gql`
  mutation CreerMateriel($dateAchat: Date!, $etat: String!, $idGrp: ID!, $localisation: String!, $marque: String!, $modele: String!, $numeroSerie: String!, $prixAchat: Decimal!, $status: String!) {
    creerMateriel(
      dateAchat: $dateAchat
      etat: $etat
      idGrp: $idGrp
      localisation: $localisation
      marque: $marque
      modele: $modele
      numeroSerie: $numeroSerie
      prixAchat: $prixAchat
      status: $status
    ) {
      materiel {
        dateAchat
        etat
        idGrp {
          IDGrp
          NomGrp
        }
        localisation
        marque
        modele
        image
        numeroSerie
        prixAchat
        status
      }
      message
    }
  }
`;


export const MODIFIER_MATERIEL = gql`
  mutation ModifierMateriel(
    $id: ID!
    $numeroSerie: String
    $marque: String
    $modele: String
    $prixAchat: Decimal
    $dateAchat: Date
    $etat: String
    $status: String
    $idGrp: ID
    $localisation: String
  ) {
    modifierMateriel(
      id: $id
      numeroSerie: $numeroSerie
      marque: $marque
      modele: $modele
      prixAchat: $prixAchat
      dateAchat: $dateAchat
      etat: $etat
      status: $status
      idGrp: $idGrp
      localisation: $localisation
    ) {
      materiel {
        dateAchat
        etat
        marque
        modele
        numeroSerie
        prixAchat
        status
        idGrp {
          IDGrp
          NomGrp
        }
        localisation
      }
      message
    }
  }
`;

export const SUPPRIMER_MATERIEL = gql`
  mutation supprimerGroupe($numeroSerie: String!) {
    supprimerMateriel(numeroSerie: $numeroSerie) {
      message
      success
    }
  }
`;