from django.db import models
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _
from sklearn.ensemble import IsolationForest
import pandas as pd
import logging
from django.db import models, transaction
from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _
from datetime import date
import uuid
from django.db.models import Q
import random

logger = logging.getLogger(__name__)

class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True

class Groupe(TimeStampedModel):
    ID_Grp = models.AutoField(primary_key=True)
    Nom_Grp = models.CharField(max_length=255)
    Description = models.TextField(blank=True)

    def __str__(self):
        return self.Nom_Grp

    class Meta:
        verbose_name = _('Groupe')
        verbose_name_plural = _('Groupes')

class Materiel(TimeStampedModel):
    class Status(models.TextChoices):
        NEUF = 'NEUF', _('NEUF')
        OPERATIONNEL = 'OPERATIONNEL', _('OPERATIONNEL')
        HORS_SERVICE = 'HORS_SERVICE', _('HORS_SERVICE')

    class StockStatus(models.TextChoices):
        EN_STOCK = 'EN_STOCK', _('EN_STOCK')
        ATTRIBUER = 'ATTRIBUER', _('ATTRIBUER')
        AU_DEPOT = 'AU_DEPOT', _('AU_DEPOT')


    id = models.AutoField(primary_key=True)
    numero_serie = models.CharField(max_length=255, unique=True, blank=True, null=True)
    IMEI_1 = models.CharField(max_length=255, blank=True, null=True)
    IMEI_2 = models.CharField(max_length=255, blank=True, null=True)
    id_grp = models.ForeignKey(Groupe, on_delete=models.CASCADE, related_name="materiels")
    marque = models.CharField(max_length=255)
    modele = models.CharField(max_length=255)
    prix_achat = models.DecimalField(max_digits=10, decimal_places=2)
    dateAchat = models.DateField()
    image = models.ImageField(upload_to='commandes/', blank=True, null=True)
    etat = models.CharField(max_length=20, choices=Status.choices, default=Status.NEUF)
    status = models.CharField(max_length=20, choices=StockStatus.choices, default=StockStatus.EN_STOCK)
    localisation = models.CharField(max_length=255)

    def __str__(self):
        return f"{self.marque} {self.modele} ({self.numero_serie})"

    @property
    def affectation_courante(self):
        """Retourne l'affectation courante du matériel ou None."""
        return self.affectations.filter(Date_retour__isnull=True).first()

    @property
    def est_affecte(self):
        """Retourne True si le matériel est actuellement affecté."""
        return self.affectation_courante is not None

    def clean(self):
        super().clean()
        if self.prix_achat < 0:
            raise ValidationError(_("Le prix d'achat ne peut pas être négatif."))
        if self.dateAchat > date.today():
            raise ValidationError(_("La date d'achat ne peut pas être dans le futur."))

        # Validation des IMEI
        if self.IMEI_1:
            if not self.IMEI_1.isdigit() or len(self.IMEI_1) != 15:
                raise ValidationError(_("L'IMEI_1 doit être un numéro de 15 chiffres."))
        
        if self.IMEI_2:
            if not self.IMEI_2.isdigit() or len(self.IMEI_2) != 15:
                raise ValidationError(_("L'IMEI_2 doit être un numéro de 15 chiffres."))

        if self.IMEI_1 and self.IMEI_2 and self.IMEI_1 == self.IMEI_2:
            raise ValidationError(_("Les deux IMEI ne peuvent pas être identiques."))

        # Validation des états et des statuts
        if self.status == self.StockStatus.EN_STOCK and self.etat == self.Status.HORS_SERVICE:
            raise ValidationError(_("Un matériel en stock doit être 'Neuf' ou 'Opérationnel'."))

        if self.status == self.StockStatus.AU_DEPOT and self.etat != self.Status.HORS_SERVICE:
            raise ValidationError(_("Un matériel au dépôt doit être 'Hors service'."))

        if self.status == self.StockStatus.ATTRIBUER and self.etat == self.Status.HORS_SERVICE:
            raise ValidationError(_("Un matériel attribué ne peut pas être 'Hors service'."))

    def update_status(self, est_stock_IT):
        if est_stock_IT:
            self.status = self.StockStatus.EN_STOCK
        else:
            self.status = self.StockStatus.ATTRIBUER
        self.save()

    def detecter_anomalies(self):
        anomalies = []

        # Vérification des incohérences état/statut
        if self.status == self.StockStatus.EN_STOCK and self.etat == self.Status.HORS_SERVICE:
            anomalies.append({
                "type": "Incohérence état/statut",
                "message": f"Le matériel {self.numero_serie} est en stock mais hors service."
            })

        if self.status == self.StockStatus.AU_DEPOT and self.etat != self.Status.HORS_SERVICE:
            anomalies.append({
                "type": "Incohérence état/statut",
                "message": f"Le matériel {self.numero_serie} est au dépôt mais n'est pas hors service."
            })

        if self.status == self.StockStatus.ATTRIBUER and self.etat == self.Status.HORS_SERVICE:
            anomalies.append({
                "type": "Incohérence état/statut",
                "message": f"Le matériel {self.numero_serie} est attribué mais hors service."
            })

        # Vérification des affectations prolongées
        affectations = self.affectations.filter(Date_retour__isnull=True)
        for affectation in affectations:
            duree_attribution = (date.today() - affectation.Date_Aff).days
            duree_max = 365 * 5

            if duree_attribution > duree_max:
                anomalies.append({
                    "type": "Durée de vie excessive",
                    "message": f"Le matériel {self.marque} {self.modele} ({self.numero_serie}) est attribué depuis {duree_attribution} jours."
                })

        return anomalies

    class Meta:
        verbose_name = _('Matériel')
        verbose_name_plural = _('Matériels')
        indexes = [
            models.Index(fields=['numero_serie']),
            models.Index(fields=['status', 'etat']),
        ]
        ordering = ['-dateAchat']

class Imprimante(Materiel):
    """
    Modèle représentant une imprimante comme un type spécifique de matériel.
    Hérite de toutes les caractéristiques du Matériel.
    """
    class TypeImprimante(models.TextChoices):
        LASER = 'LASER', _('Imprimante Laser')
        JET_ENCRE = 'JET_ENCRE', _('Imprimante Jet d\'Encre')
        MATRICIELLE = 'MATRICIELLE', _('Imprimante Matricielle')
        THERMIQUE = 'THERMIQUE', _('Imprimante Thermique')
        AUTRE = 'AUTRE', _('Autre Type d\'Imprimante')

    # Type spécifique d'imprimante
    type_imprimante = models.CharField(
        max_length=20, 
        choices=TypeImprimante.choices, 
        default=TypeImprimante.AUTRE
    )

    # Capacités spécifiques (optionnel)
    capacite_impression_noir = models.BooleanField(default=True)
    capacite_impression_couleur = models.BooleanField(default=False)
    
    # Détails techniques supplémentaires
    resolution_impression = models.CharField(max_length=100, blank=True, null=True)
    vitesse_impression_ppm = models.IntegerField(null=True, blank=True)

    def clean(self):
        """
        Validation personnalisée pour l'imprimante
        """
        super().clean()
        
        # Validation de la vitesse d'impression
        if self.vitesse_impression_ppm is not None and self.vitesse_impression_ppm < 0:
            raise ValidationError(_("La vitesse d'impression ne peut pas être négative."))

    def save(self, *args, **kwargs):
        """
        Personnalisation de la sauvegarde
        """
        # Assure que le matériel est bien marqué comme une imprimante
        self.type_materiel = 'IMPRIMANTE'
        super().save(*args, **kwargs)

    class Meta:
        verbose_name = _('Imprimante')
        verbose_name_plural = _('Imprimantes')

class Commande(TimeStampedModel):
    ID_Com = models.AutoField(primary_key=True)
    Groupe = models.ForeignKey(Groupe, on_delete=models.CASCADE, related_name="commandes")
    Marque = models.CharField(max_length=255)
    Modele = models.CharField(max_length=255)
    Quantite = models.IntegerField()
    Date_Commande = models.DateField()
    Priorite = models.CharField(max_length=255,blank=True, null=True)
    Prevision = models.CharField(max_length=255)
    Budget = models.DecimalField(max_digits=15, decimal_places=2,blank=True, null=True)
    Image = models.ImageField(upload_to='commandes/', blank=True, null=True)

    def __str__(self):
        return f"Commande {self.ID_Com}"

    @property
    def quantite_livree_totale(self):
        """Retourne la quantité totale déjà livrée pour cette commande."""
        return sum(livraison.Quantite_Livre for livraison in self.livraisons.all())

    @property
    def quantite_restante(self):
        """Retourne la quantité restante à livrer pour cette commande."""
        return self.Quantite - self.quantite_livree_totale

    def clean(self):
        """Validation pour s'assurer que la quantité de la commande est positive."""
        super().clean()
        if self.Quantite <= 0:
            raise ValidationError(_("La quantité de la commande doit être positive."))

    class Meta:
        verbose_name = _('Commande')
        verbose_name_plural = _('Commandes')


class Livraison(TimeStampedModel):
    ID_Liv = models.AutoField(primary_key=True)
    ID_Com = models.ForeignKey(Commande, on_delete=models.CASCADE, related_name="livraisons")
    Date_Livraison = models.DateField()
    Fournisseur = models.CharField(max_length=255, blank=True, null=True)
    Garantie = models.CharField(max_length=255, blank=True, null=True)
    Lot_SN = models.TextField(blank=True, null=True)
    Quantite_Livre = models.IntegerField()
    Prix_unit = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    Prix_total = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    Reduction = models.CharField(max_length=255, blank=True, null=True)
    Marque = models.CharField(max_length=255)
    Modele = models.CharField(max_length=255)
    Destinataire = models.ForeignKey(
        'Utilisateur',
        on_delete=models.PROTECT,
        related_name='livraisons_recues',
        help_text=_("Utilisateur de type Stock IT ou Bureau qui recevra le matériel")
    )

    def __str__(self):
        return f"Livraison {self.ID_Liv}"

    def generate_imei(self):
        """Génère un numéro IMEI unique de 15 chiffres."""
        while True:
            imei = ''.join(random.SystemRandom().choices('0123456789', k=15))
            if not Materiel.objects.filter(Q(IMEI_1=imei) | Q(IMEI_2=imei)).exists():
                return imei

    def clean(self):
        super().clean()
        
        # Validation du Destinataire
        if not (self.Destinataire.est_stock_IT or self.Destinataire.est_bureau):
            raise ValidationError({
                'Destinataire': _("Le Destinataire doit être un utilisateur de type Stock IT ou Bureau.")
            })

        # Validation du prix unitaire et total
        if self.Prix_unit and self.Prix_unit < 0:
            raise ValidationError({'Prix_unit': _("Le prix unitaire ne peut pas être négatif.")})
        if self.Prix_total and self.Prix_total < 0:
            raise ValidationError({'Prix_total': _("Le prix total ne peut pas être négatif.")})

        # Validation de la quantité livrée
        if self.Quantite_Livre <= 0:
            raise ValidationError(_("La quantité livrée doit être positive."))

        # Vérification que la quantité livrée ne dépasse pas la quantité restante de la commande
        if self.ID_Com.quantite_restante < self.Quantite_Livre:
            raise ValidationError(
                _("La quantité livrée dépasse la quantité restante pour cette commande. "
                  "Quantité restante : {}").format(self.ID_Com.quantite_restante)
            )

        # Validation des numéros de série
        if self.Lot_SN:
            numeros_serie = [sn.strip() for sn in self.Lot_SN.split(';') if sn.strip()]
            
            if len(numeros_serie) != self.Quantite_Livre:
                raise ValidationError(
                    _("Le nombre de numéros de série ({}) ne correspond pas à la quantité livrée ({}).")
                    .format(len(numeros_serie), self.Quantite_Livre)
                )

            if len(numeros_serie) != len(set(numeros_serie)):
                raise ValidationError(_("Des numéros de série sont en double dans le lot."))

            # Vérifie uniquement les numéros de série existants s'ils sont fournis
            existing_sns = Materiel.objects.filter(
                numero_serie__in=numeros_serie
            ).values_list('numero_serie', flat=True)
            if existing_sns:
                raise ValidationError(
                    _("Les numéros de série suivants existent déjà : {}.")
                    .format(", ".join(existing_sns))
                )

    def generate_unique_serial_number(self):
        while True:
            sn = str(uuid.uuid4())
            if not Materiel.objects.filter(numero_serie=sn).exists():
                return sn

    @transaction.atomic
    def create_materiels_from_lot_sn(self):
        try:
            created_materiels = []

            # Préparation des numéros de série
            if self.Lot_SN:
                numeros_serie = [sn.strip() for sn in self.Lot_SN.split(";") if sn.strip()]
            else:
                numeros_serie = [None] * self.Quantite_Livre

            logger.info(f"Création de {len(numeros_serie)} matériels pour la livraison {self.ID_Liv}")
            logger.info(f"Données de base: Marque={self.Marque}, Modele={self.Modele}, "
                        f"Prix={self.Prix_unit}, Date={self.Date_Livraison}")

            # Création des matériels
            for i, numero_serie in enumerate(numeros_serie):
                try:
                    logger.info(f"Création du matériel {i+1}/{len(numeros_serie)}")
                    materiel = Materiel(
                        numero_serie=numero_serie,
                        IMEI_1=None,
                        IMEI_2=None,
                        marque=self.Marque,
                        modele=self.Modele,
                        prix_achat=self.Prix_unit,
                        dateAchat=self.Date_Livraison,
                        etat=Materiel.Status.NEUF,  # Set status to NEUF (New)
                        id_grp=self.ID_Com.Groupe,
                        image=self.ID_Com.Image,
                        status=Materiel.StockStatus.EN_STOCK,
                        localisation=self.Destinataire.lieu
                    )
                    
                    logger.info(f"Validation du matériel {numero_serie}")
                    materiel.full_clean()
                    created_materiels.append(materiel)

                except ValidationError as ve:
                    logger.error(f"Erreur de validation pour le matériel {numero_serie}: {str(ve)}")
                    raise ValidationError(f"Erreur lors de la création du matériel {i+1}: {str(ve)}")

            # Sauvegarde des matériels et création des affectations
            for materiel in created_materiels:
                materiel.save()
                logger.info(f"Matériel sauvegardé: {materiel.numero_serie}")
                
                # Création de l'affectation
                try:
                    affectation = Affectation(
                        Materiel=materiel,
                        ID_User=self.Destinataire,
                        Date_Aff=self.Date_Livraison
                    )
                    
                    if self.Destinataire.est_stock_IT:
                        affectation.Date_retour = self.Date_Livraison
                        materiel.etat = Materiel.Status.NEUF 

                    affectation.save()
                    logger.info(f"Affectation créée pour {materiel.numero_serie}")
                except Exception as e:
                    logger.error(f"Erreur lors de la création de l'affectation: {str(e)}")
                    raise ValidationError(f"Erreur lors de la création de l'affectation: {str(e)}")

            return created_materiels

        except Exception as e:
            logger.error(f"Erreur globale: {str(e)}", exc_info=True)
            raise ValidationError(f"Une erreur s'est produite: {str(e)}")

    def save(self, *args, **kwargs):
        is_new = not self.pk
        self.full_clean()
        
        with transaction.atomic():
            super().save(*args, **kwargs)
            
            if is_new:
                self.create_materiels_from_lot_sn()

    class Meta:
        verbose_name = _('Livraison')
        verbose_name_plural = _('Livraisons')

        
class Departement(models.Model):
    ID_Dep = models.AutoField(primary_key=True)
    Nom_Dep = models.CharField(max_length=255)
    Responsable = models.CharField(max_length=255)

    def __str__(self):
        return self.Nom_Dep

class Utilisateur(models.Model):
    id_user = models.AutoField(primary_key=True)
    matricule = models.CharField(max_length=255, blank=True, null=True)
    id_dep = models.ForeignKey(
        Departement,
        on_delete=models.CASCADE,
        related_name="utilisateurs",
        null=True,
        blank=True
    )
    nom = models.CharField(max_length=255)
    email = models.EmailField()
    poste = models.CharField(max_length=255, blank=True, null=True)
    lieu = models.CharField(max_length=255)
    numero_flotte = models.CharField(max_length=255, blank=True, null=True)
    date_embauche = models.DateField(blank=True, null=True)
    date_debauche = models.DateField(blank=True, null=True)
    est_personnel = models.BooleanField(default=True)
    est_stock_IT = models.BooleanField(default=False)
    est_bureau = models.BooleanField(default=False)

    def __str__(self):
        return self.nom

    def clean(self):
        super().clean()

        count_true = sum([self.est_personnel, self.est_stock_IT, self.est_bureau])
        if count_true > 1:
            raise ValidationError(_("Un utilisateur ne peut être qu'un seul type : Personnel, Stock IT ou Bureau."))
        if count_true == 0:
            raise ValidationError(_("Un type d'utilisateur doit être sélectionné."))

        if (self.est_personnel or self.est_stock_IT) and not self.id_dep:
            raise ValidationError(_("Le département est obligatoire pour les utilisateurs de type Personnel et Stock IT."))

        if self.est_personnel:
            if not self.matricule:
                raise ValidationError(_("Le matricule est obligatoire pour les utilisateurs de type Personnel."))

            required_fields = [self.nom, self.email, self.poste, self.lieu, self.date_embauche]
            if any(field is None or field == '' for field in required_fields):
                raise ValidationError(_("Tous les champs sauf Date de débauche sont obligatoires pour le personnel."))

        elif self.est_stock_IT or self.est_bureau:
            required_fields = [self.nom, self.email, self.lieu]
            if any(field is None or field == '' for field in required_fields):
                raise ValidationError(_("Nom, email et Lieu sont obligatoires pour les utilisateurs de type Stock IT ou Bureau."))     

from transformers import pipeline
from django.core.exceptions import ValidationError
from django.utils.translation import gettext as _
import re
        
class CommentAIAnalyzer:
    def __init__(self):
        # Initialiser le modèle de classification
        self.classifier = pipeline(
            "text-classification",
            model="distilbert-base-uncased",
            return_all_scores=True
        )
        
        # Définir les étiquettes pour l'entraînement
        self.labels = {
            "HORS_SERVICE": [
                "panne", "cassé", "hs", "défectueux", "problème",
                "ne fonctionne pas", "dysfonctionnement", "abîmé"
            ],
            "OPERATIONNEL": [
                "ok", "bon état", "fonctionne", "opérationnel",
                "correct", "utilisable", "satisfaisant"
            ],
            "NEUF": [
                "neuf", "new", "parfait état", "comme neuf",
                "intact", "non utilisé", "emballé"
            ]
        }

    def preprocess_comment(self, comment):
        """Nettoie et normalise le commentaire"""
        if not comment:
            return ""
        comment = comment.lower()
        comment = re.sub(r'[^\w\s]', ' ', comment)
        return comment.strip()

    def analyze_comment(self, comment):
        """Analyse le commentaire et retourne l'état suggéré"""
        preprocessed_comment = self.preprocess_comment(comment)
        if not preprocessed_comment:
            return Materiel.Status.OPERATIONNEL

        # Première passe : recherche de mots-clés directs
        for etat, mots_cles in self.labels.items():
            for mot in mots_cles:
                if mot in preprocessed_comment:
                    return getattr(Materiel.Status, etat)

        # Deuxième passe : analyse IA
        try:
            predictions = self.classifier(preprocessed_comment)[0]
            # Trier les prédictions par score
            predictions.sort(key=lambda x: x['score'], reverse=True)
            top_prediction = predictions[0]['label']
            
            # Mapper la prédiction à un état
            if 'damage' in top_prediction or 'broken' in top_prediction:
                return Materiel.Status.HORS_SERVICE
            elif 'new' in top_prediction:
                return Materiel.Status.NEUF
            else:
                return Materiel.Status.OPERATIONNEL
                    
        except Exception as e:
            # En cas d'erreur de l'IA, utiliser la logique par défaut
            print(f"Erreur lors de l'analyse IA: {str(e)}")
            return Materiel.Status.OPERATIONNEL


class Affectation(models.Model):
    ID_Aff = models.AutoField(primary_key=True)
    Materiel = models.ForeignKey(
        Materiel, 
        on_delete=models.CASCADE, 
        related_name="affectations_materiel"  
    )

    ID_User = models.ForeignKey(
        'Utilisateur', 
        on_delete=models.CASCADE, 
        related_name="affectations_utilisateur",  
        blank=True, 
        null=True
    )

    ID_Imprimante = models.ForeignKey(
        'Imprimante', 
        on_delete=models.CASCADE, 
        related_name="affectations_imprimante", 
        blank=True, 
        null=True
    )

    numero_serie_affectation = models.CharField(max_length=255, blank=True, null=True)
    imei_1_affectation = models.CharField(max_length=15, blank=True, null=True)
    imei_2_affectation = models.CharField(max_length=15, blank=True, null=True)
    etat_avant_affectation = models.CharField(max_length=255, blank=True, null=True)
    Description = models.TextField(blank=True, null=True)
    Date_Aff = models.DateField()
    Date_retour = models.DateField(blank=True, null=True)

    stock_retour = models.ForeignKey(
        'Utilisateur',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="retours_recus",
        help_text=_("Stock IT qui a reçu le matériel lors du retour")
    )

    commentaire_retour = models.TextField(
        blank=True,
        null=True,
        help_text=_(
            "Commentaire sur l'état du matériel lors du retour. "
            "Utilisez 'HS' pour Hors Service, 'OK' pour Opérationnel, "
            "'NEW' pour Neuf. Par défaut, l'état sera 'Opérationnel'."
        )
    )

    class Meta:
        verbose_name = _('Affectation')
        verbose_name_plural = _('Affectations')
        constraints = [
            models.CheckConstraint(
                check=(
                    Q(ID_User__isnull=True, ID_Imprimante__isnull=False) |
                    Q(ID_User__isnull=False, ID_Imprimante__isnull=True)
                ),
                name='unique_destination_constraint'
            )
        ]

@receiver(post_save, sender=Affectation)
def update_materiel_status_and_location(sender, instance, created, **kwargs):
    materiel = instance.Materiel
    
    if instance.Date_retour:
        # L'état est déjà mis à jour dans la méthode save() de l'affectation
        if instance.stock_retour:
            materiel.localisation = instance.stock_retour.lieu
    else:
        if instance.ID_User.est_stock_IT:
            materiel.status = Materiel.StockStatus.EN_STOCK
        else:
            materiel.status = Materiel.StockStatus.ATTRIBUER
        materiel.localisation = instance.ID_User.lieu
    
    materiel.save()


# Optionnel : Ajout d'un signal pour mettre à jour la localisation si l'utilisateur change de lieu
@receiver(post_save, sender='inventaire.Utilisateur')
def update_materiel_location_on_user_change(sender, instance, **kwargs):
    """
    Met à jour la localisation des matériels affectés si l'utilisateur change de lieu
    """
    # Trouve tous les matériels actuellement affectés à cet utilisateur
    affectations_actives = Affectation.objects.filter(
        ID_User=instance,
        Date_retour__isnull=True
    )
    
    # Met à jour la localisation de chaque matériel
    for affectation in affectations_actives:
        materiel = affectation.Materiel
        materiel.localisation = instance.lieu
        materiel.save()
        
        
