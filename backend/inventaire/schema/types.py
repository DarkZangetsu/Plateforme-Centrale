import graphene
from graphene_django import DjangoObjectType
from graphene import relay
from graphene_file_upload.scalars import Upload
from .. import models
from django.db import transaction
from django.core.exceptions import ValidationError
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors
import numpy as np
from typing import List, Tuple, Dict
import logging

class GroupeType(DjangoObjectType):
        class Meta:
            model = models.Groupe
            fields = ['ID_Grp', 'Nom_Grp', 'Description', 'materiels', 'commandes']
            interfaces = (relay.Node,)
            filter_fields = {
                'Nom_Grp': ['exact', 'icontains'],
                'ID_Grp': ['exact']
            }

class MaterielType(DjangoObjectType):
    status_display = graphene.String()
    etat_display = graphene.String()

    class Meta:
        model = models.Materiel
        fields = [
            'id',
            'numero_serie',
            'IMEI_1',
            'IMEI_2',
            'id_grp',
            'marque',
            'modele',
            'prix_achat',
            'dateAchat',
            'image',
            'etat',
            'status',
            'localisation',
            'affectations'
        ]
        interfaces = (relay.Node,)
        filter_fields = {
            'numero_serie': ['exact', 'icontains'],
            'status': ['exact'],
            'etat': ['exact']
        }

    def resolve_status_display(self, info):
        return dict(models.Materiel.StockStatus.choices).get(self.status)

    def resolve_etat_display(self, info):
        return dict(models.Materiel.Status.choices).get(self.etat)

class ImprimanteType(DjangoObjectType):
    class Meta:
        model = models.Imprimante
        fields = [
            'id',
            'numero_serie',
            'IMEI_1',
            'IMEI_2',
            'id_grp',
            'marque',
            'modele',
            'prix_achat',
            'dateAchat',
            'image',
            'etat',
            'status',
            'localisation',
            'type_imprimante',
            'capacite_impression_noir',
            'capacite_impression_couleur',
            'resolution_impression',
            'vitesse_impression_ppm'
        ]
        interfaces = (relay.Node,)
        filter_fields = {
            'numero_serie': ['exact', 'icontains'],
            'type_imprimante': ['exact'],
            'marque': ['exact', 'icontains'],
            'etat': ['exact'],
            'status': ['exact']
        }
     


class CommandeType(DjangoObjectType):
    class Meta:
        model = models.Commande
        fields = ['ID_Com', 'Groupe', 'Marque', 'Modele', 
                  'Quantite', 'Date_Commande', 'Priorite', 'Prevision', 
                  'Budget', 'Image']
        use_connection = True

    # Mapper un champ pour l'utiliser en camelCase
    dateCommande = graphene.Field(graphene.Date, source="Date_Commande")
    idCom = graphene.Field(graphene.ID, source="ID_Com")
    quantiteRestante = graphene.Field(graphene.Int)
    total_livraison = graphene.Field(graphene.Int)

    def resolve_quantiteRestante(self, info):
        return self.quantite_restante
    
    def resolve_total_livraison(self, info):
        return self.total_livraison

class LivraisonType(DjangoObjectType):
        numeros_serie = graphene.List(graphene.String)
        
        class Meta:
            model = models.Livraison
            fields = ['ID_Liv', 'ID_Com', 'Date_Livraison', 'Fournisseur', 
                    'Garantie', 'Lot_SN', 'Quantite_Livre', 'Prix_unit', 
                    'Prix_total', 'Reduction', 'Marque', 'Modele', 
                    'Destinataire']
            interfaces = (relay.Node,)
        
        def resolve_numeros_serie(self, info):
            return self.get_num_series()


class AffectationType(DjangoObjectType):
    class Meta:
        model = models.Affectation
        fields = [
            'ID_Aff',
            'Materiel',
            'numero_serie_affectation',
            'imei_1_affectation',
            'imei_2_affectation',
            'etat_avant_affectation',
            'Description',
            'ID_User',
            'ID_Imprimante',
            'Date_Aff',
            'Date_retour',
            'stock_retour',
            'commentaire_retour'
        ]
        interfaces = (relay.Node,)
        filter_fields = {
            'ID_Aff': ['exact'],
            'Materiel': ['exact'],
            'ID_User': ['exact'],
            'ID_Imprimante': ['exact'],
            'Date_Aff': ['exact', 'gte', 'lte'],
            'Date_retour': ['isnull', 'exact', 'gte', 'lte'],
            'stock_retour': ['exact', 'isnull']
        }

class AffectationInput(graphene.InputObjectType):
    materiel_id = graphene.ID(required=True)
    numero_serie_affectation = graphene.String()
    imei_1_affectation = graphene.String()
    imei_2_affectation = graphene.String()
    etat_avant_affectation = graphene.String()
    description = graphene.String()
    id_user = graphene.ID()
    id_imprimante = graphene.ID()  # Nouveau champ pour l'imprimante
    date_aff = graphene.Date(required=True)
    date_retour = graphene.Date()
    stock_retour = graphene.ID()
    commentaire_retour = graphene.String()

  
class UpdateAffectationInput(graphene.InputObjectType):
    ID_Aff = graphene.ID(required=True)
    materiel_id = graphene.ID(required=True)
    numero_serie_affectation = graphene.String()
    imei_1_affectation = graphene.String()
    imei_2_affectation = graphene.String()
    etat_avant_affectation = graphene.String()
    description = graphene.String()
    id_user = graphene.ID()
    id_imprimante = graphene.ID()  # Nouveau champ pour l'imprimante
    date_aff = graphene.Date(required=True)


class ReturnAffectationInput(graphene.InputObjectType):
    ID_Aff = graphene.ID(required=True)
    date_retour = graphene.Date(required=True)
    stock_retour = graphene.ID(required=True)
    commentaire_retour = graphene.String()

class CreateAffectationPayload(graphene.ObjectType):
    success = graphene.Boolean()
    affectation = graphene.Field(AffectationType)
    errors = graphene.List(graphene.String)

class UpdateAffectationPayload(graphene.ObjectType):
    success = graphene.Boolean()
    affectation = graphene.Field(AffectationType)
    errors = graphene.List(graphene.String)

class ReturnAffectationPayload(graphene.ObjectType):
    success = graphene.Boolean()
    affectation = graphene.Field(AffectationType)
    errors = graphene.List(graphene.String)


class DepartementType(DjangoObjectType):
        class Meta:
            model = models.Departement
            fields = ['ID_Dep', 'Nom_Dep', 'Responsable']
            interfaces = (relay.Node,)
            filter_fields = {
                'Nom_Dep': ['exact', 'icontains']
            }

class UtilisateurType(DjangoObjectType):
        class Meta:
            model = models.Utilisateur
    
            fields = ['id_user', 'matricule', 'id_dep', 'nom', 'email', 'poste', 
                    'lieu','numero_flotte', 'est_personnel', 'est_stock_IT', 'est_bureau', 'date_embauche','date_debauche'
                    ]
            interfaces = (relay.Node,)
            filter_fields = {
                'nom': ['exact', 'icontains'],
                'email': ['exact'],
                'est_personnel': ['exact'],
                'est_stock_IT': ['exact'],
                'est_bureau': ['exact']
            }



class PersonnelInput(graphene.InputObjectType):
    matricule = graphene.String(required=True)
    NomDep = graphene.String(required=True)  
    nom = graphene.String(required=True)
    email = graphene.String(required=True)
    poste = graphene.String(required=True)
    lieu = graphene.String(required=True)
    numero_flotte = graphene.String()
    date_embauche = graphene.Date(required=False)


class ImportPersonnelPayload(graphene.ObjectType):
    success = graphene.Boolean()
    message = graphene.String()
    personnel = graphene.List(lambda: UtilisateurType)
    

class CreateDepartementInput(graphene.InputObjectType):
    nom_dep = graphene.String(required=True)
    responsable = graphene.String(required=True)

class UpdateDepartementInput(graphene.InputObjectType):
    nom_dep = graphene.String()
    responsable = graphene.String()

class PaginatedDepartementResult(graphene.ObjectType):
    departements = graphene.List(DepartementType)
    total_count = graphene.Int()
    page = graphene.Int()
    page_size = graphene.Int()