import graphene
from .types import *
from .. import models
from .filters import *
from graphene_django.filter import DjangoFilterConnectionField
from django.db.models import Sum, F, Q
import logging

logger = logging.getLogger(__name__)


class Query(graphene.ObjectType):
    # Queries avec pagination et filtrage
    all_groupes = DjangoFilterConnectionField(GroupeType)
    all_materiels = DjangoFilterConnectionField(MaterielType)
    all_imprimantes = DjangoFilterConnectionField(ImprimanteType)  
    all_utilisateurs = DjangoFilterConnectionField(UtilisateurType)
    all_affectations = DjangoFilterConnectionField(AffectationType)
    all_departements = DjangoFilterConnectionField(DepartementType)
    all_commandes = DjangoFilterConnectionField(CommandeType, filterset_class=CommandeFilterSet)
    all_livraisons = DjangoFilterConnectionField(LivraisonType, filterset_class=LivraisonFilterSet)

    # Requêtes personnalisées
    utilisateurs_stock_bureau = graphene.List(UtilisateurType)
    utilisateurs_personnel_bureau = graphene.List(UtilisateurType)
    stockList = graphene.List(UtilisateurType)

    # Requête pour un groupe par ID
    groupe = graphene.Field(GroupeType, id=graphene.ID(required=True))

    # Requête pour un matériel ou une imprimante par numéro de série
    materiel = graphene.Field(MaterielType, numero_serie=graphene.String(required=True))

    # Requête pour un utilisateur par ID
    utilisateur = graphene.Field(UtilisateurType, id=graphene.ID(required=True))

    # Requête pour une imprimante par ID
    imprimante = graphene.Field(ImprimanteType, id=graphene.ID(required=True))

    # Requêtes de recherche avancée
    recherche_materiel = graphene.List(
        MaterielType,
        terme=graphene.String(required=True),
        etat=graphene.String(),
        status=graphene.String()
    )

    materiels_par_groupe = graphene.List(
        MaterielType,
        groupe_id=graphene.ID(required=True),
        etat=graphene.String()
    )

    affectations_actives = graphene.List(
        AffectationType,
        utilisateur_id=graphene.ID()
    )

    materiels_non_affectes = graphene.List(
        MaterielType,
        etat=graphene.String()
    )

    commandes_non_livrees = DjangoFilterConnectionField(
        CommandeType,
        filterset_class=CommandeFilterSet,
        date_debut=graphene.Date(),
        date_fin=graphene.Date()
    )

    # Résolveurs pour les utilisateurs
    def resolve_utilisateurs_stock_bureau(self, info):
        return models.Utilisateur.objects.filter(Q(est_stock_IT=True) | Q(est_bureau=True))

    def resolve_utilisateurs_personnel_bureau(self, info):
        return models.Utilisateur.objects.filter(Q(est_personnel=True) | Q(est_bureau=True))

    def resolve_stockList(self, info):
        return models.Utilisateur.objects.filter(est_stock_IT=True)

    # Résolveur pour un groupe par ID
    def resolve_groupe(self, info, id):
        try:
            return models.Groupe.objects.get(pk=id)
        except models.Groupe.DoesNotExist:
            raise Exception("Groupe introuvable")

    # Résolveur pour un matériel ou une imprimante par numéro de série
    def resolve_materiel(self, info, numero_serie):
        try:
            return models.Materiel.objects.select_related('id_grp').get(numero_serie=numero_serie)
        except models.Materiel.DoesNotExist:
            try:
                return models.Imprimante.objects.select_related('id_grp').get(numero_serie=numero_serie)
            except models.Imprimante.DoesNotExist:
                raise Exception("Matériel ou imprimante introuvable")

    # Résolveur pour un utilisateur par ID
    def resolve_utilisateur(self, info, id):
        try:
            return models.Utilisateur.objects.select_related('id_dep').get(pk=id)
        except models.Utilisateur.DoesNotExist:
            raise Exception("Utilisateur introuvable")

    # Résolveur pour une imprimante par ID
    def resolve_imprimante(self, info, id):
        try:
            return models.Imprimante.objects.get(pk=id)
        except models.Imprimante.DoesNotExist:
            raise Exception("Imprimante introuvable")

    # Résolveur pour la recherche avancée de matériels et imprimantes
    def resolve_recherche_materiel(self, info, terme, etat=None, status=None):
        query = models.Materiel.objects.select_related('id_grp').filter(
            Q(numero_serie__icontains=terme) |
            Q(marque__icontains=terme) |
            Q(modele__icontains=terme)
        )

        
        imprimantes = models.Imprimante.objects.filter(
            Q(numero_serie__icontains=terme) |
            Q(marque__icontains=terme) |
            Q(modele__icontains=terme)
        )

        if etat:
            query = query.filter(etat=etat)
            imprimantes = imprimantes.filter(etat=etat)

        if status:
            query = query.filter(status=status)
            imprimantes = imprimantes.filter(status=status)

        return query.union(imprimantes)

    # Résolveur pour les matériels par groupe
    def resolve_materiels_par_groupe(self, info, groupe_id, etat=None):
        query = models.Materiel.objects.filter(id_grp_id=groupe_id)
        if etat:
            query = query.filter(etat=etat)
        return query.select_related('id_grp')

    # Résolveur pour les affectations actives
    def resolve_affectations_actives(self, info, utilisateur_id=None):
        query = models.Affectation.objects.filter(Date_retour__isnull=True)
        if utilisateur_id:
            query = query.filter(Q(ID_User_id=utilisateur_id) | Q(ID_Imprimante_id=utilisateur_id))
        return query.select_related('Materiel', 'ID_User', 'ID_Imprimante')

    # Résolveur pour les matériels non affectés
    def resolve_materiels_non_affectes(self, info, etat=None):
        query = models.Materiel.objects.filter(status=models.Materiel.StockStatus.EN_STOCK).exclude(
            Q(affectations__Date_retour__isnull=True) | Q(affectations__ID_Imprimante__isnull=False)
        )
        if etat:
            query = query.filter(etat=etat)
        return query.select_related('id_grp')

    # Résolveur pour les commandes non livrées
    def resolve_commandes_non_livrees(self, info, **kwargs):
        query = models.Commande.objects.annotate(
            total_livraison=Sum('livraisons__Quantite_Livre', default=0)
        ).filter(
            Q(total_livraison__lt=F('Quantite')) | Q(livraisons__isnull=True)
        )

        date_debut = kwargs.get('date_debut')
        date_fin = kwargs.get('date_fin')

        if date_debut:
            query = query.filter(Date_Commande__gte=date_debut)
        if date_fin:
            query = query.filter(Date_Commande__lte=date_fin)

        return query.select_related('Groupe').distinct()
    