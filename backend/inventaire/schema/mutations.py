from decimal import Decimal
import graphene
from django.core.exceptions import ValidationError
from graphql import GraphQLError
from .types import *
from .. import models
from datetime import datetime
import os
import uuid
from graphene_file_upload.scalars import Upload
from django.db import transaction
from django.core.exceptions import ValidationError
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors
import numpy as np
from typing import List, Tuple, Dict
import logging
from django.db.models import Q
logger = logging.getLogger(__name__)
from django.db import transaction
from graphql_relay import from_global_id
from django.utils import timezone 
from decimal import Decimal
import graphene
from django.core.exceptions import ValidationError
from graphql import GraphQLError
from .types import *
from .. import models
from datetime import datetime
import os
import uuid
from graphene_file_upload.scalars import Upload
from django.db import transaction
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors
import numpy as np
from typing import List, Tuple, Dict
from django.db.models import Q
import logging

logger = logging.getLogger(__name__)
from django.utils.translation import gettext_lazy as _


# Mutations pour Groupe
class CreerGroupe(graphene.Mutation):
    class Arguments:
        nom = graphene.String(required=True)
        description = graphene.String(required=False)

    groupe = graphene.Field(GroupeType)
    message = graphene.String()

    def mutate(self, info, nom, description):
        try:
            groupe = models.Groupe.objects.create(
                Nom_Grp=nom,
                Description=description
            )
            return CreerGroupe(groupe=groupe, message="Groupe créé avec succès")
        except Exception as e:
            raise GraphQLError(str(e))

class ModifierGroupe(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)
        nom = graphene.String()
        description = graphene.String()

    groupe = graphene.Field(GroupeType)
    message = graphene.String()

    def mutate(self, info, id, **kwargs):
        try:
            groupe = models.Groupe.objects.get(pk=id)
            for key, value in kwargs.items():
                if value is not None:
                    setattr(groupe, 'Nom_Grp' if key == 'nom' else 'Description', value)
            groupe.save()
            return ModifierGroupe(groupe=groupe, message="Groupe modifié avec succès")
        except models.Groupe.DoesNotExist:
            raise GraphQLError("Groupe non trouvé")

class SupprimerGroupe(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)

    success = graphene.Boolean()
    message = graphene.String()

    def mutate(self, info, id):
        try:
            groupe = models.Groupe.objects.get(pk=id)
            groupe.delete()
            return SupprimerGroupe(success=True, message="Groupe supprimé avec succès")
        except models.Groupe.DoesNotExist:
            raise GraphQLError("Groupe non trouvé")

# Mutations pour Materiel
class CreerMateriel(graphene.Mutation):
    class Arguments:
        numero_serie = graphene.String(required=True)
        id_grp = graphene.ID(required=True)
        marque = graphene.String(required=True)
        modele = graphene.String(required=True)
        prix_achat = graphene.Decimal()
        dateAchat = graphene.Date(required=True)
        image = Upload()
        etat = graphene.String(required=True)
        status = graphene.String(required=True)
        localisation = graphene.String(required=True)

    materiel = graphene.Field(MaterielType)
    message = graphene.String()

    def mutate(self, info, **kwargs):
        try:
            groupe = models.Groupe.objects.get(pk=kwargs['id_grp'])
            materiel = models.Materiel.objects.create(
                numero_serie=kwargs['numero_serie'],
                id_grp=groupe,
                marque=kwargs['marque'],
                modele=kwargs['modele'],
                prix_achat=kwargs['prix_achat'],
                dateAchat=kwargs['dateAchat'],
                image=kwargs['image '] if 'image' in kwargs else None,
                etat=kwargs['etat'],
                status=kwargs['status'],
                localisation=kwargs['localisation']
            )
            return CreerMateriel(materiel=materiel, message="Matériel créé avec succès")
        except models.Groupe.DoesNotExist:
            raise GraphQLError("Groupe non trouvé")
        except ValidationError as e:
            raise GraphQLError(str(e))

class ModifierMateriel(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)
        numero_serie = graphene.String()
        id_grp = graphene.ID()
        marque = graphene.String()
        modele = graphene.String()
        prix_achat = graphene.Decimal()
        dateAchat = graphene.Date()
        image = Upload()
        etat = graphene.String()
        status = graphene.String()
        localisation = graphene.String()

    materiel = graphene.Field(MaterielType)
    message = graphene.String()

    def mutate(self, info, id, numero_serie=None, **kwargs):
        try:
            # Récupérer le matériel existant par ID
            materiel = models.Materiel.objects.get(id=id)

            # Si un nouveau numéro de série est fourni, vérifiez son unicité
            if numero_serie:
                if models.Materiel.objects.filter(numero_serie=numero_serie).exclude(id=id).exists():
                    raise GraphQLError("Le numéro de série doit être unique.")
                materiel.numero_serie = numero_serie

            # Traiter le champ id_grp s'il est présent
            if 'id_grp' in kwargs and kwargs['id_grp'] is not None:
                try:
                    groupe = models.Groupe.objects.get(ID_Grp=kwargs['id_grp'])
                    materiel.id_grp = groupe
                    kwargs.pop('id_grp')  # Retirer id_grp de kwargs
                except models.Groupe.DoesNotExist:
                    raise GraphQLError(f"Groupe avec l'ID {kwargs['id_grp']} n'existe pas")

            # Mettez à jour les autres champs
            for key, value in kwargs.items():
                if value is not None:
                    setattr(materiel, key, value)

            # Validation des données avant de sauvegarder
            materiel.clean()  # Appel à la méthode clean pour valider les données

            # Sauvegarder les modifications
            materiel.save()
            return ModifierMateriel(materiel=materiel, message="Matériel modifié avec succès")
        
        except models.Materiel.DoesNotExist:
            raise GraphQLError("Matériel non trouvé")
        except ValidationError as ve:
            raise GraphQLError(str(ve))
        except Exception as e:
            raise GraphQLError(str(e))

class SupprimerMateriel(graphene.Mutation):
    class Arguments:
        numero_serie = graphene.String(required=True)

    success = graphene.Boolean()
    message = graphene.String()

    def mutate(self, info, numero_serie):
        try:
            materiel = models.Materiel.objects.get(numero_serie=numero_serie)
            materiel.delete()
            return SupprimerMateriel(success=True, message="Matériel supprimé avec succès")
        except models.Materiel.DoesNotExist:
            raise GraphQLError("Matériel non trouvé")

# Mutations pour Affectation


class CreateAffectation(graphene.Mutation):
    class Arguments:
        input = AffectationInput(required=True)

    Output = CreateAffectationPayload

    @classmethod
    def mutate(cls, root, info, input):
        try:
            with transaction.atomic():
                # Récupération du matériel
                try:
                    materiel = models.Materiel.objects.get(pk=input.materiel_id)
                except models.Materiel.DoesNotExist:
                    logger.error(f"Matériel ID={input.materiel_id} introuvable.")
                    raise GraphQLError(f"Le matériel avec l'ID {input.materiel_id} n'existe pas.")

                # Récupération du destinataire (Utilisateur ou Imprimante)
                if input.id_user:
                    try:
                        destinataire = models.Utilisateur.objects.get(pk=input.id_user)
                    except models.Utilisateur.DoesNotExist:
                        logger.error(f"Utilisateur ID={input.id_user} introuvable.")
                        raise GraphQLError(f"L'utilisateur avec l'ID {input.id_user} n'existe pas.")
                elif input.id_imprimante:
                    try:
                        destinataire = models.Imprimante.objects.get(pk=input.id_imprimante)
                    except models.Imprimante.DoesNotExist:
                        logger.error(f"Imprimante ID={input.id_imprimante} introuvable.")
                        raise GraphQLError(f"L'imprimante avec l'ID {input.id_imprimante} n'existe pas.")
                else:
                    raise GraphQLError("Un destinataire (Utilisateur ou Imprimante) doit être spécifié.")

                # Vérification des affectations existantes
                existing_affectation = models.Affectation.objects.filter(
                    Materiel=materiel,
                    Date_retour__isnull=True
                ).first()

                if existing_affectation:
                    logger.warning("Affectation existante non terminée pour ce matériel.")
                    raise GraphQLError("Ce matériel est déjà affecté et n'a pas été retourné.")

                # Création de l'affectation
                affectation = models.Affectation(
                    Materiel=materiel,
                    ID_User=destinataire if isinstance(destinataire, models.Utilisateur) else None,
                    ID_Imprimante=destinataire if isinstance(destinataire, models.Imprimante) else None,
                    Date_Aff=input.date_aff,
                    numero_serie_affectation=input.numero_serie_affectation,
                    imei_1_affectation=input.imei_1_affectation,
                    imei_2_affectation=input.imei_2_affectation,
                    etat_avant_affectation=input.etat_avant_affectation,
                    Description=input.description,
                    Date_retour=input.date_retour
                )
                affectation.save()

                # Mise à jour des propriétés du matériel
                materiel.localisation = destinataire.lieu

                if isinstance(destinataire, models.Utilisateur) and destinataire.est_stock_IT:
                    materiel.status = models.Materiel.StockStatus.EN_STOCK
                else:
                    materiel.status = models.Materiel.StockStatus.ATTRIBUER

                if input.numero_serie_affectation:
                    materiel.numero_serie = input.numero_serie_affectation

                if input.imei_1_affectation:
                    materiel.IMEI_1 = input.imei_1_affectation

                if input.imei_2_affectation:
                    materiel.IMEI_2 = input.imei_2_affectation

                materiel.save()

                logger.info(f"Affectation créée avec succès : ID={affectation.ID_Aff}")
                return CreateAffectationPayload(
                    success=True,
                    affectation=affectation,
                    errors=None
                )

        except ValidationError as ve:
            logger.error(f"Validation error: {str(ve)}")
            return CreateAffectationPayload(
                success=False,
                affectation=None,
                errors=[str(ve)]
            )
        except Exception as e:
            logger.exception("Erreur interne lors de la création de l'affectation.")
            return CreateAffectationPayload(
                success=False,
                affectation=None,
                errors=[f"Erreur interne : {str(e)}"]
            )


import graphene
import logging
from django.utils import timezone
from django.core.exceptions import ValidationError
from graphql import GraphQLError

logger = logging.getLogger(__name__)

class UpdateAffectation(graphene.Mutation):
    class Arguments:
        input = UpdateAffectationInput(required=True)

    Output = UpdateAffectationPayload

    @classmethod
    def mutate(cls, root, info, input):
        try:
            with transaction.atomic():
                # Récupération de l'affectation
                try:
                    affectation = models.Affectation.objects.get(pk=input.ID_Aff)
                except models.Affectation.DoesNotExist:
                    logger.error(f"Affectation ID={input.ID_Aff} introuvable.")
                    return UpdateAffectationPayload(
                        success=False,
                        affectation=None,
                        errors=[f"L'affectation avec l'ID {input.ID_Aff} n'existe pas."]
                    )

                # Récupération du matériel
                try:
                    materiel = models.Materiel.objects.get(pk=input.materiel_id)
                except models.Materiel.DoesNotExist:
                    logger.error(f"Matériel ID={input.materiel_id} introuvable.")
                    return UpdateAffectationPayload(
                        success=False,
                        affectation=None,
                        errors=[f"Le matériel avec l'ID {input.materiel_id} n'existe pas."]
                    )

                # Récupération du destinataire (Utilisateur ou Imprimante)
                destinataire = None
                if input.id_user:
                    try:
                        destinataire = models.Utilisateur.objects.get(pk=input.id_user)
                    except models.Utilisateur.DoesNotExist:
                        logger.error(f"Utilisateur ID={input.id_user} introuvable.")
                        return UpdateAffectationPayload(
                            success=False,
                            affectation=None,
                            errors=[f"L'utilisateur avec l'ID {input.id_user} n'existe pas."]
                        )
                elif input.id_imprimante:
                    try:
                        destinataire = models.Imprimante.objects.get(pk=input.id_imprimante)
                    except models.Imprimante.DoesNotExist:
                        logger.error(f"Imprimante ID={input.id_imprimante} introuvable.")
                        return UpdateAffectationPayload(
                            success=False,
                            affectation=None,
                            errors=[f"L'imprimante avec l'ID {input.id_imprimante} n'existe pas."]
                        )

                # Mise à jour de l'affectation
                affectation.Materiel = materiel
                affectation.ID_User = destinataire if isinstance(destinataire, models.Utilisateur) else None
                affectation.ID_Imprimante = destinataire if isinstance(destinataire, models.Imprimante) else None
                affectation.Date_Aff = input.date_aff
                affectation.numero_serie_affectation = input.numero_serie_affectation
                affectation.imei_1_affectation = input.imei_1_affectation
                affectation.imei_2_affectation = input.imei_2_affectation
                affectation.etat_avant_affectation = input.etat_avant_affectation
                affectation.Description = input.description

                affectation.save()
                materiel.save()

                logger.info(f"Affectation mise à jour avec succès : ID={affectation.ID_Aff}")
                return UpdateAffectationPayload(
                    success=True,
                    affectation=affectation,
                    errors=None
                )

        except Exception as e:
            logger.exception(f"Erreur lors de la mise à jour de l'affectation: {str(e)}")
            return UpdateAffectationPayload(
                success=False,
                affectation=None,
                errors=[f"Erreur interne : {str(e)}"]
            )

class DeleteAffectation(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)

    success = graphene.Boolean()

    def mutate(self, info, id):
        try:
            affectation = models.Affectation.objects.get(pk=id)
            affectation.delete()
            return DeleteAffectation(success=True)
        except models.Affectation.DoesNotExist:
            return DeleteAffectation(success=False)


import graphene
from graphene_django import DjangoObjectType
from graphene import relay
from graphql import GraphQLError
from django.core.exceptions import ValidationError
from graphql_relay import from_global_id


class ReturnAffectation(graphene.Mutation):
    class Arguments:
        input = ReturnAffectationInput(required=True)

    Output = ReturnAffectationPayload

    @classmethod
    def mutate(cls, root, info, input):
        try:
            # Validate input
            if not input.ID_Aff or not input.stock_retour:
                return ReturnAffectationPayload(
                    success=False,
                    errors=["L'ID de l'affectation et le stock de retour sont requis."]
                )

            ID_Aff = input.ID_Aff
            stock_retour_id = input.stock_retour
            
            print("ID_Aff :"+ID_Aff+" stock_retour_id :"+stock_retour_id)

            # Fetch objects
            try:
                affectation = models.Affectation.objects.get(pk=ID_Aff)
                stock_retour = models.Utilisateur.objects.get(pk=stock_retour_id)
            except (models.Affectation.DoesNotExist, models.Utilisateur.DoesNotExist):
                return ReturnAffectationPayload(
                    success=False,
                    errors=["Affectation ou stock de retour non trouvé."]
                )

            # Additional validations
            if not stock_retour.est_stock_IT:
                return ReturnAffectationPayload(
                    success=False,
                    errors=["Le stock de retour doit être un utilisateur de type Stock IT."]
                )

            # Update affectation
            affectation.Date_retour = input.date_retour
            affectation.stock_retour = stock_retour
            affectation.commentaire_retour = input.commentaire_retour

            # Validate and save
            affectation.full_clean()
            affectation.save()

            # Update material state
            nouvel_etat = affectation.determiner_etat_from_commentaire()
            affectation.Materiel.etat = nouvel_etat

            if nouvel_etat == models.Materiel.Status.HORS_SERVICE:
                affectation.Materiel.status = models.Materiel.StockStatus.AU_DEPOT
            else:
                affectation.Materiel.status = models.Materiel.StockStatus.EN_STOCK
            
            affectation.Materiel.localisation = stock_retour.lieu
            affectation.Materiel.save()

            return ReturnAffectationPayload(
                affectation=affectation,
                success=True
            )

        except ValidationError as e:
            return ReturnAffectationPayload(
                success=False,
                errors=[str(e)]
            )
        except Exception as e:
            return ReturnAffectationPayload(
                success=False,
                errors=[f"Une erreur inattendue s'est produite : {str(e)}"]
            )

import graphene
from graphene_file_upload.scalars import Upload
import os
import uuid
from django.conf import settings
from django.core.files.base import ContentFile
from graphql import GraphQLError


class CreerCommande(graphene.Mutation):
    class Arguments:
        groupe = graphene.ID(required=True)
        marque = graphene.String(required=True)
        modele = graphene.String(required=True)
        quantite = graphene.Int(required=True)
        date_commande = graphene.Date(required=True)
        priorite = graphene.String(required=False)
        prevision = graphene.String(required=True)
        budget = graphene.Decimal(required=False)
        image = Upload()  # Le fichier est géré avec Upload

    commande = graphene.Field(CommandeType)
    message = graphene.String()

    def mutate(self, info, **kwargs):
        try:
            groupe = models.Groupe.objects.get(pk=kwargs['groupe'])

            # Gestion du fichier image
            image_path = None
            uploaded_file = kwargs.pop('image', None)
            print(uploaded_file)
            if uploaded_file:
                # Validation du type de fichier
                if not hasattr(uploaded_file, 'name'):
                    raise GraphQLError("Le fichier envoyé n'est pas valide.")
                
                # Sauvegarde du fichier
                upload_dir = 'media/commandes'
                os.makedirs(upload_dir, exist_ok=True)
                filename = f"commande_{uuid.uuid4()}{os.path.splitext(uploaded_file.name)[1]}"
                file_path = os.path.join(upload_dir, filename)

                with default_storage.open(file_path, 'wb+') as destination:
                    for chunk in uploaded_file.chunks():
                        destination.write(chunk)

                image_path = f'commandes/{filename}'

            # Création de la commande
            commande = models.Commande.objects.create(
                Groupe=groupe,
                Marque=kwargs['marque'],
                Modele=kwargs['modele'],
                Quantite=kwargs['quantite'],
                Date_Commande=kwargs['date_commande'],
                Priorite=kwargs['priorite'],
                Prevision=kwargs['prevision'],
                Budget=kwargs['budget'],
                Image=image_path
            )

            return CreerCommande(commande=commande, message="Commande créée avec succès")

        except models.Groupe.DoesNotExist:
            raise GraphQLError("Groupe non trouvé")
        except Exception as e:
            raise GraphQLError(f"Erreur inattendue : {str(e)}") 


class ModifierCommande(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)
        groupe = graphene.ID()
        marque = graphene.String()
        modele = graphene.String()
        quantite = graphene.Int()
        date_commande = graphene.Date()  
        priorite = graphene.String()
        prevision = graphene.String()
        budget = graphene.Decimal() 
        image = Upload()

    commande = graphene.Field(CommandeType)
    message = graphene.String()
    print('debut image reception')
    

    def mutate(self, info, id, **kwargs):
        print('debut pp reception')
        try:
            
            commande = models.Commande.objects.get(pk=id)
            print("Debut modification commande")
            
            # Traitement spécial pour le budget
            if 'budget' in kwargs:
                try:
                    kwargs['budget'] = Decimal(str(kwargs['budget']))
                except:
                    raise GraphQLError("Format de budget invalide")
            print("fin traitement budget")

            # Traitement du groupe
            if 'groupe' in kwargs:
                try:
                    groupe_instance = models.Groupe.objects.get(pk=kwargs['groupe'])
                    commande.Groupe = groupe_instance
                    del kwargs['groupe']  # Retirer groupe des kwargs
                except models.Groupe.DoesNotExist:
                    raise GraphQLError("Groupe non trouvé")
            print("fin traitement groupe")
            
            # Mise à jour des autres champs
            for field, value in kwargs.items():
                if value is not None:
                    field_name = field.capitalize()  # Convertir en PascalCase
                    setattr(commande, field_name, value)
            
            commande.save()
            print("fin traitement commande")
            return ModifierCommande(commande=commande, message="Commande modifiée avec succès")
            
        except Exception as e:
            raise GraphQLError(str(e))
        
        

class SupprimerCommande(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)

    success = graphene.Boolean()
    message = graphene.String()

    def mutate(self, info, id):
        try:
            commande = models.Commande.objects.get(pk=id)
            commande.delete()
            return SupprimerCommande(success=True, message="Commande supprimée avec succès")
        except models.Commande.DoesNotExist:
            raise GraphQLError("Commande non trouvée")

# Mutations pour Livraison
class CreerLivraison(graphene.Mutation):
    class Arguments:
        id_com = graphene.ID(required=True)
        date_livraison = graphene.Date(required=True)
        fournisseur = graphene.String()
        garantie = graphene.String()
        lot_sn = graphene.String(required=False)
        quantite_livre = graphene.Int(required=True)
        prix_unit = graphene.Decimal()
        prix_total = graphene.Decimal()
        reduction = graphene.String(required=False)
        marque = graphene.String(required=True)
        modele = graphene.String(required=True)
        destinataire = graphene.ID(required=True) 

    livraison = graphene.Field(LivraisonType)
    message = graphene.String()
    
    print("Reception")

    def mutate(self, info, **kwargs):
         # Supposons que vous avez déjà récupéré les valeurs nécessaires
        commande = models.Commande.objects.get(pk=kwargs['id_com'])
        destinataire = models.Utilisateur.objects.get(pk=kwargs['destinataire'])
        # Récupération des valeurs
        date_livraison = kwargs['date_livraison']
        fournisseur = kwargs.get('fournisseur', '')
        garantie = kwargs.get('garantie', '')
        lot_sn = kwargs.get('lot_sn', '')
        quantite_livre = kwargs['quantite_livre']
        prix_unit = kwargs.get('prix_unit', 0)
        prix_total = kwargs.get('prix_total', 0)
        reduction = kwargs.get('reduction', '')
        marque = kwargs['marque']
        modele = kwargs['modele']

            # Affichage des types et des valeurs
        print("idCom:", type(commande), "=", commande)
        print("dateLivraison:", type(date_livraison), "=", date_livraison)
        print("fournisseur:", type(fournisseur), "=", fournisseur)
        print("garantie:", type(garantie), "=", garantie)
        print("lotSn:", type(lot_sn), "=", lot_sn)
        print("quantiteLivre:", type(quantite_livre), "=", quantite_livre)
        print("prixUnit:", type(prix_unit), "=", prix_unit)
        print("prixTotal:", type(prix_total), "=", prix_total)
        print("reduction:", type(reduction), "=", reduction)
        print("marque:", type(marque), "=", marque)
        print("modele:", type(modele), "=", modele)
        print("destinataire:", type(destinataire), "=", destinataire)
        
        try:
            print("Debut Creation Livraison")          

            # Création de la livraison
            livraison = models.Livraison.objects.create(
                ID_Com=commande,
                Date_Livraison=date_livraison,
                Fournisseur=fournisseur,
                Garantie=garantie,
                Lot_SN=lot_sn,
                Quantite_Livre=quantite_livre,
                Prix_unit=prix_unit,
                Prix_total=prix_total,
                Reduction=reduction,
                Marque=marque,
                Modele=modele,
                Destinataire=destinataire
            )
            print("Success creation")
            return CreerLivraison(livraison=livraison, message="Livraison créée avec succès")
        except models.Commande.DoesNotExist:
            raise GraphQLError("Commande non trouvée")
        except models.Utilisateur.DoesNotExist:
            raise GraphQLError("Utilisateur destinataire non trouvé")
        except Exception as e:
            raise GraphQLError(f"Erreur lors de la création de la livraison: {e}")

class ModifierLivraison(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)
        date_livraison = graphene.Date()
        fournisseur = graphene.String()
        garantie = graphene.String()
        lot_sn = graphene.String()
        quantite_livre = graphene.Int()
        prix_unit = graphene.Decimal()
        reduction = graphene.String()
        marque = graphene.String()
        modele = graphene.String()
        destination = graphene.ID()  # ID de l'utilisateur destinataire

    livraison = graphene.Field(LivraisonType)
    message = graphene.String()

    def mutate(self, info, id, **kwargs):
        try:
            livraison = models.Livraison.objects.get(pk=id)

            # Mise à jour des champs
            if 'destination' in kwargs and kwargs['destination'] is not None:
                livraison.Destinataire = models.Utilisateur.objects.get(pk=kwargs['destination'])

            # Mapping des champs avec les noms correspondants dans le modèle
            field_mapping = {
                'date_livraison': 'Date_Livraison',
                'fournisseur': 'Fournisseur',
                'garantie': 'Garantie',
                'lot_sn': 'Lot_SN',
                'quantite_livre': 'Quantite_Livre',
                'prix_unit': 'Prix_unit',
                'reduction': 'Reduction',
                'marque': 'Marque',
                'modele': 'Modele'
            }

            for key, value in kwargs.items():
                if value is not None:
                    field_name = field_mapping.get(key, key)
                    setattr(livraison, field_name, value)

            livraison.save()
            return ModifierLivraison(livraison=livraison, message="Livraison modifiée avec succès")
        except models.Livraison.DoesNotExist:
            raise GraphQLError("Livraison non trouvée")
        except models.Utilisateur.DoesNotExist:
            raise GraphQLError("Utilisateur destinataire non trouvé")
        except Exception as e:
            raise GraphQLError(f"Erreur lors de la modification de la livraison: {e}")


class SupprimerLivraison(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)

    success = graphene.Boolean()
    message = graphene.String()

    def mutate(self, info, id):
        try:
            livraison = models.Livraison.objects.get(pk=id)
            livraison.delete()
            return SupprimerLivraison(success=True, message="Livraison supprimée avec succès")
        except models.Livraison.DoesNotExist:
            raise GraphQLError("Livraison non trouvée")
        except Exception as e:
            raise GraphQLError(f"Erreur lors de la suppression de la livraison: {e}")


class CreateUtilisateurInput(graphene.InputObjectType):
    matricule = graphene.String(required=False)
    id_dep = graphene.ID(required=True)
    nom = graphene.String(required=True)
    email = graphene.String(required=True)
    poste = graphene.String(required=False)
    lieu = graphene.String(required=True)
    numero_flotte = graphene.String(required=False)
    date_embauche = graphene.Date(required=False)
    date_debauche = graphene.Date(required=False)
    est_personnel = graphene.Boolean(required=False, default_value=False)
    est_stock_IT = graphene.Boolean(required=False, default_value=False)
    est_bureau = graphene.Boolean(required=False, default_value=False)

class CreateUtilisateur(graphene.Mutation):
    class Arguments:
        input = CreateUtilisateurInput(required=True)

    utilisateur = graphene.Field(UtilisateurType)
    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @staticmethod
    def mutate(root, info, input):
        try:
            # Validation des types d'utilisateur
            count_true = sum([
                input.get('est_personnel', False), 
                input.get('est_stock_IT', False), 
                input.get('est_bureau', False)
            ])
            
            if count_true > 1:
                raise ValidationError(_("Un utilisateur ne peut être qu'un seul type : Personnel, Stock IT ou Bureau."))
            
            if count_true == 0:
                raise ValidationError(_("Un type d'utilisateur doit être sélectionné."))

            # Validation du département
            if (input.get('est_personnel', False) or input.get('est_stock_IT', False)) and not input.get('id_dep'):
                raise ValidationError(_("Le département est obligatoire pour les utilisateurs de type Personnel et Stock IT."))

            # Récupération du département
            departement = None
            if input.get('id_dep'):
                try:
                    departement = models.Departement.objects.get(ID_Dep=input['id_dep'])
                except models.Departement.DoesNotExist:
                    raise ValidationError(_("Le département spécifié n'existe pas."))

            # Validation spécifique pour le personnel
            if input.get('est_personnel', False):
                if not input.get('matricule'):
                    raise ValidationError(_("Le matricule est obligatoire pour les utilisateurs de type Personnel."))

                required_fields = [
                    input.get('nom'), 
                    input.get('email'), 
                    input.get('poste'), 
                    input.get('lieu'), 
                    input.get('date_embauche')
                ]
                if any(field is None or field == '' for field in required_fields):
                    raise ValidationError(_("Tous les champs sauf Date de débauche sont obligatoires pour le personnel."))

            # Validation pour Stock IT et Bureau
            elif input.get('est_stock_IT', False) or input.get('est_bureau', False):
                required_fields = [
                    input.get('nom'), 
                    input.get('email'), 
                    input.get('lieu')
                ]
                if any(field is None or field == '' for field in required_fields):
                    raise ValidationError(_("Nom, email et Lieu sont obligatoires pour les utilisateurs de type Stock IT ou Bureau."))

            # Création de l'utilisateur
            utilisateur = models.Utilisateur.objects.create(
                matricule=input.get('matricule'),
                id_dep=departement,
                nom=input['nom'],
                email=input['email'],
                poste=input.get('poste'),
                lieu=input['lieu'],
                numero_flotte=input.get('numero_flotte'),
                date_embauche=input.get('date_embauche'),
                date_debauche=input.get('date_debauche'),
                est_personnel=input.get('est_personnel', False),
                est_stock_IT=input.get('est_stock_IT', False),
                est_bureau=input.get('est_bureau', False)
            )

            return CreateUtilisateur(utilisateur=utilisateur, success=True)

        except ValidationError as e:
            return CreateUtilisateur(success=False, errors=e.messages)
        except Exception as e:
            return CreateUtilisateur(success=False, errors=[str(e)])

class UpdateUtilisateurInput(graphene.InputObjectType):
    id_user = graphene.ID(required=True)
    matricule = graphene.String(required=False)
    id_dep = graphene.ID(required=False)
    nom = graphene.String(required=False)
    email = graphene.String(required=False)
    poste = graphene.String(required=False)
    lieu = graphene.String(required=False)
    numero_flotte = graphene.String(required=False)
    date_embauche = graphene.Date(required=False)
    date_debauche = graphene.Date(required=False)
    est_personnel = graphene.Boolean(required=False)
    est_stock_IT = graphene.Boolean(required=False)
    est_bureau = graphene.Boolean(required=False)

class UpdateUtilisateur(graphene.Mutation):
    class Arguments:
        input = UpdateUtilisateurInput(required=True)

    utilisateur = graphene.Field(UtilisateurType)
    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @staticmethod
    def mutate(root, info, input):
        try:
            # Récupérer l'utilisateur existant
            try:
                utilisateur = models.Utilisateur.objects.get(id_user=input['id_user'])
            except models.Utilisateur.DoesNotExist:
                raise ValidationError(_("Utilisateur non trouvé."))

            # Validation des types d'utilisateur si modifiés
            types_to_check = ['est_personnel', 'est_stock_IT', 'est_bureau']
            modified_types = [t for t in types_to_check if t in input]
            
            if modified_types:
                count_true = sum(input.get(t, getattr(utilisateur, t)) for t in types_to_check)
                
                if count_true > 1:
                    raise ValidationError(_("Un utilisateur ne peut être qu'un seul type : Personnel, Stock IT ou Bureau."))
                
                if count_true == 0:
                    raise ValidationError(_("Un type d'utilisateur doit être sélectionné."))

            # Mise à jour du département si nécessaire
            departement = utilisateur.id_dep
            if input.get('id_dep'):
                try:
                    departement = models.Departement.objects.get(ID_Dep=input['id_dep'])
                except models.Departement.DoesNotExist:
                    raise ValidationError(_("Le département spécifié n'existe pas."))

            # Validation du type de personnel
            current_type = (
                'personnel' if utilisateur.est_personnel else 
                'stock_IT' if utilisateur.est_stock_IT else 
                'bureau'
            )

            new_type = (
                'personnel' if input.get('est_personnel', utilisateur.est_personnel) else 
                'stock_IT' if input.get('est_stock_IT', utilisateur.est_stock_IT) else 
                'bureau'
            )

            # Validations spécifiques selon le type
            if new_type == 'personnel':
                if not input.get('matricule') and not utilisateur.matricule:
                    raise ValidationError(_("Le matricule est obligatoire pour les utilisateurs de type Personnel."))

                required_fields = [
                    input.get('nom', utilisateur.nom),
                    input.get('email', utilisateur.email),
                    input.get('poste', utilisateur.poste),
                    input.get('lieu', utilisateur.lieu),
                    input.get('date_embauche', utilisateur.date_embauche)
                ]
                if any(field is None or field == '' for field in required_fields):
                    raise ValidationError(_("Tous les champs sauf Date de débauche sont obligatoires pour le personnel."))

                # Vérification du département pour le personnel et stock IT
                if not input.get('id_dep') and not utilisateur.id_dep:
                    raise ValidationError(_("Le département est obligatoire pour les utilisateurs de type Personnel."))

            elif new_type in ['stock_IT', 'bureau']:
                required_fields = [
                    input.get('nom', utilisateur.nom),
                    input.get('email', utilisateur.email),
                    input.get('lieu', utilisateur.lieu)
                ]
                if any(field is None or field == '' for field in required_fields):
                    raise ValidationError(_("Nom, email et Lieu sont obligatoires pour les utilisateurs de type Stock IT ou Bureau."))

                # Vérification du département pour le stock IT
                if new_type == 'stock_IT' and not input.get('id_dep') and not utilisateur.id_dep:
                    raise ValidationError(_("Le département est obligatoire pour les utilisateurs de type Stock IT."))

            # Mise à jour des champs
            utilisateur.matricule = input.get('matricule', utilisateur.matricule)
            utilisateur.id_dep = departement
            utilisateur.nom = input.get('nom', utilisateur.nom)
            utilisateur.email = input.get('email', utilisateur.email)
            utilisateur.poste = input.get('poste', utilisateur.poste)
            utilisateur.lieu = input.get('lieu', utilisateur.lieu)
            utilisateur.numero_flotte = input.get('numero_flotte', utilisateur.numero_flotte)
            utilisateur.date_embauche = input.get('date_embauche', utilisateur.date_embauche)
            utilisateur.date_debauche = input.get('date_debauche', utilisateur.date_debauche)
            
            # Mise à jour des types
            utilisateur.est_personnel = input.get('est_personnel', utilisateur.est_personnel)
            utilisateur.est_stock_IT = input.get('est_stock_IT', utilisateur.est_stock_IT)
            utilisateur.est_bureau = input.get('est_bureau', utilisateur.est_bureau)

            utilisateur.full_clean()
            utilisateur.save()

            return UpdateUtilisateur(utilisateur=utilisateur, success=True)

        except ValidationError as e:
            return UpdateUtilisateur(success=False, errors=e.messages)
        except Exception as e:
            return UpdateUtilisateur(success=False, errors=[str(e)])

class DeleteUtilisateur(graphene.Mutation):
    class Arguments:
        id_user = graphene.ID(required=True)

    success = graphene.Boolean()
    errors = graphene.List(graphene.String)

    @staticmethod
    def mutate(root, info, id_user):
        try:
            utilisateur = models.Utilisateur.objects.get(id_user=id_user)
            utilisateur.delete()
            return DeleteUtilisateur(success=True)
        except models.Utilisateur.DoesNotExist:
            return DeleteUtilisateur(success=False, errors=[_("Utilisateur non trouvé.")])
        except Exception as e:
            return DeleteUtilisateur(success=False, errors=[str(e)])
     
class IAImportService:
    def __init__(self):
        self.vectorizer = TfidfVectorizer(lowercase=True)
        self.knn = NearestNeighbors(n_neighbors=1, metric='cosine')
        self.logger = logging.getLogger(__name__)

    def train_model(self, departements: List[models.Departement]):
        """Entraîne le modèle sur les départements existants"""
        dept_names = [dept.Nom_Dep for dept in departements]
        if not dept_names:
            return
        
        features = self.vectorizer.fit_transform(dept_names)
        self.knn.fit(features)

    def suggest_department(self, poste: str, lieu: str) -> Tuple[models.Departement, float]:
        """Suggère un département basé sur le poste et le lieu"""
        text = f"{poste} {lieu}"
        features = self.vectorizer.transform([text])
        distances, indices = self.knn.kneighbors(features)
        
        # Assurez-vous que l'indice est de type int pour accéder au QuerySet
        suggested_dept = models.Departement.objects.all()[int(indices[0][0])]  # Conversion de l'indice en int
        return (
            suggested_dept,
            1 - distances[0][0]  # Convertit la distance en score de confiance
        )

    def validate_email_format(self, email: str) -> Dict[str, any]:
        """Valide le format de l'email et suggère des corrections"""
        common_domains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com','@ades-solaire.org']
        domain = email.split('@')[-1] if '@' in email else ''
        
        suggestions = []
        if domain and domain not in common_domains:
            # Trouve le domaine le plus proche
            features = self.vectorizer.transform([domain])
            closest_domain = min(common_domains, key=lambda x: self.vectorizer.transform([x]).dot(features.T)[0,0])
            suggestions.append(f"Domaine suggéré: {closest_domain}")
            
        return {
            'is_valid': '@' in email and '.' in email.split('@')[1],
            'suggestions': suggestions
        }

    def update_or_create_personnel(self, p_data: PersonnelInput, all_departments: Dict[str, models.Departement]) -> Tuple[models.Utilisateur, str]:
        """
        Met à jour ou crée un utilisateur basé sur les données d'entrée.
        Retourne l'utilisateur et le type d'opération (création ou mise à jour)
        """
        # Validation du département
        departement = all_departments.get(p_data.NomDep)
        if not departement:
            # Si le département n'est pas trouvé, essayer de suggérer un département
            suggested_dept, confidence = self.suggest_department(p_data.poste, p_data.lieu)
            if confidence > 0.8:
                departement = suggested_dept
                warnings.append(f"Département suggéré pour {p_data.email}: {suggested_dept.Nom_Dep}")
            else:
                raise ValidationError(f"Département '{p_data.NomDep}' n'existe pas")

        # Validation de l'email
        email_validation = self.validate_email_format(p_data.email)
        if not email_validation['is_valid']:
            raise ValidationError(
                f"Format d'email invalide pour {p_data.email}. "
                f"Suggestions: {', '.join(email_validation['suggestions'])}"
            )

        # Recherche de l'utilisateur existant par matricule
        existing_user = models.Utilisateur.objects.filter(matricule=p_data.matricule).first()
        
        if existing_user:
            # Mise à jour de l'utilisateur existant
            existing_user.nom = p_data.nom
            existing_user.email = p_data.email
            existing_user.id_dep = departement
            existing_user.poste = p_data.poste
            existing_user.lieu = p_data.lieu
            existing_user.numero_flotte = p_data.numero_flotte
            existing_user.date_embauche = p_data.date_embauche
            
            # Validation et sauvegarde de l'utilisateur mis à jour
            existing_user.full_clean()
            existing_user.save()
            return existing_user, 'updated'
        
        # Création d'un nouvel utilisateur
        new_user = models.Utilisateur(
            matricule=p_data.matricule,
            id_dep=departement,
            nom=p_data.nom,
            email=p_data.email,
            poste=p_data.poste,
            lieu=p_data.lieu,
            numero_flotte=p_data.numero_flotte,
            date_embauche=p_data.date_embauche,
            est_personnel=True,
            est_stock_IT=False,
            est_bureau=False
        )
        
        # Validation et sauvegarde du nouvel utilisateur
        new_user.full_clean()
        new_user.save()
        return new_user, 'created'
    
class ImportPersonnelMutation(graphene.Mutation):
    class Arguments:
        personnel = graphene.List(PersonnelInput, required=True)
        
    Output = ImportPersonnelPayload

    @classmethod
    def mutate(cls, root, info, personnel):
        created_personnel = []
        updated_personnel = []
        errors = []
        warnings = []
        
        # Initialiser le service IA
        ia_service = IAImportService()
        print("Debut import")
        try:
            # Charger tous les départements une seule fois dans un dictionnaire pour une recherche rapide par nom
            all_departments = {dept.Nom_Dep: dept for dept in models.Departement.objects.all()}
            ia_service.train_model(list(all_departments.values()))  # Entraîner le modèle avec les départements existants
            
            # Utiliser le gestionnaire de contexte de transaction Django
            with transaction.atomic():
                for p_data in personnel:
                    try:
                        # Utiliser la nouvelle méthode pour mettre à jour ou créer
                        if not p_data.NomDep:
                            suggested_dept, confidence = ia_service.suggest_department(
                                p_data.poste, p_data.lieu
                            )
                            if confidence > 0.8:
                                p_data.NomDep = suggested_dept.Nom_Dep
                                warnings.append(
                                    f"Département suggéré pour {p_data.email}: {suggested_dept.Nom_Dep}"
                                )
                        
                        # Mise à jour ou création de l'utilisateur
                        user, operation_type = ia_service.update_or_create_personnel(p_data, all_departments)
                        
                        # Suivre les utilisateurs créés ou mis à jour
                        if operation_type == 'created':
                            created_personnel.append(user)
                        else:
                            updated_personnel.append(user)
                        
                    except ValidationError as e:
                        errors.append(f"Erreur de validation pour {p_data.email}: {str(e)}")
                    except Exception as e:
                        errors.append(f"Erreur pour {p_data.email}: {str(e)}")
            
            # Construction du message de retour
            message_parts = []
            if created_personnel:
                message_parts.append(f"{len(created_personnel)} personnel(s) créés")
            if updated_personnel:
                message_parts.append(f"{len(updated_personnel)} personnel(s) mis à jour")
            if warnings:
                message_parts.append(f"Avertissements: {'; '.join(warnings)}")
            if errors:
                message_parts.append(f"Erreurs: {'; '.join(errors)}")
                
            print("Fin creation") 
            return ImportPersonnelPayload(
                success=bool(created_personnel or updated_personnel),
                message=" | ".join(message_parts),
                personnel=created_personnel + updated_personnel
            )
              
        except Exception as e:
            return ImportPersonnelPayload(
                success=False,
                message=f"Erreur lors de l'import: {str(e)}",
                personnel=[]
            )
            
            
class CreateDepartement(graphene.Mutation):
    class Arguments:
        input = CreateDepartementInput(required=True)

    departement = graphene.Field(DepartementType)

    def mutate(self, info, input):
        departement = models.Departement.objects.create(
            Nom_Dep=input.nom_dep,
            Responsable=input.responsable
        )
        return CreateDepartement(departement=departement)

class UpdateDepartement(graphene.Mutation):
    class Arguments:
        ID_Dep = graphene.ID(required=True)
        input = UpdateDepartementInput(required=True)

    departement = graphene.Field(DepartementType)

    def mutate(self, info, ID_Dep, input):
        try:
            departement = models.Departement.objects.get(pk=ID_Dep)
            
            if input.nom_dep is not None:
                departement.Nom_Dep = input.nom_dep
            if input.responsable is not None:
                departement.Responsable = input.responsable
            
            departement.save()
            return UpdateDepartement(departement=departement)
        except models.Departement.DoesNotExist:
            return None

class DeleteDepartement(graphene.Mutation):
    class Arguments:
        ID_Dep = graphene.ID(required=True)

    success = graphene.Boolean()

    def mutate(self, info, ID_Dep):
        try:
            departement = models.Departement.objects.get(pk=ID_Dep)
            departement.delete()
            return DeleteDepartement(success=True)
        except models.Departement.DoesNotExist:
            return DeleteDepartement(success=False)

# Mutation principale
class Mutation(graphene.ObjectType):
    # Groupe
    creer_groupe = CreerGroupe.Field()
    modifier_groupe = ModifierGroupe.Field()
    supprimer_groupe = SupprimerGroupe.Field()

    # Materiel 
    creer_materiel = CreerMateriel.Field()
    modifier_materiel = ModifierMateriel.Field()
    supprimer_materiel = SupprimerMateriel.Field()

    # Affectation 
    create_affectation = CreateAffectation.Field()
    update_affectation = UpdateAffectation.Field()
    delete_affectation = DeleteAffectation.Field()
    return_affectation = ReturnAffectation.Field()

    # Commande
    creer_commande = CreerCommande.Field()
    modifier_commande = ModifierCommande.Field()
    supprimer_commande = SupprimerCommande.Field()

    # Livraison
    creer_livraison = CreerLivraison.Field()
    modifier_livraison = ModifierLivraison.Field()
    supprimer_livraison = SupprimerLivraison.Field()
    
    # Utilisateur
    create_utilisateur = CreateUtilisateur.Field()
    update_utilisateur = UpdateUtilisateur.Field()
    delete_utilisateur = DeleteUtilisateur.Field()
    
    import_personnel = ImportPersonnelMutation.Field()
    
    create_departement = CreateDepartement.Field()
    update_departement = UpdateDepartement.Field()
    delete_departement = DeleteDepartement.Field()