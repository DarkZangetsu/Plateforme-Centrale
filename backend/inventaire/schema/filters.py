from django_filters import FilterSet, DateFilter, CharFilter, NumberFilter
from ..models import *



class CommandeFilterSet(FilterSet):
    # Filtres personnalisés
    date_min = DateFilter(field_name='Date_Commande', lookup_expr='gte')
    date_max = DateFilter(field_name='Date_Commande', lookup_expr='lte')
    marque_contains = CharFilter(field_name='Marque', lookup_expr='icontains')
    modele_contains = CharFilter(field_name='Modele', lookup_expr='icontains')

    class Meta:
        model = Commande
        fields = {
            'ID_Com': ['exact'],
            'Groupe': ['exact'],
            'Marque': ['exact', 'icontains'],
            'Modele': ['exact', 'icontains'],
            'Quantite': ['exact', 'lt', 'gt'],
            'Date_Commande': ['exact', 'lt', 'gt'],
            'Priorite': ['exact'],
            'Prevision': ['exact'],
            'Budget': ['exact', 'lt', 'gt']
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Rendre tous les filtres optionnels
        for field in self.form.fields.values():
            field.required = False

class LivraisonFilterSet(FilterSet):
    # Ajout de filtres personnalisés pour plus de flexibilité
    date_min = DateFilter(field_name='Date_Livraison', lookup_expr='gte')
    date_max = DateFilter(field_name='Date_Livraison', lookup_expr='lte')
    fournisseur_contains = CharFilter(field_name='Fournisseur', lookup_expr='icontains')
    prix_min = NumberFilter(field_name='Prix_total', lookup_expr='gte')
    prix_max = NumberFilter(field_name='Prix_total', lookup_expr='lte')

    class Meta:
        model = Livraison
        fields = {
            'ID_Liv': ['exact'],
            'ID_Com': ['exact'],
            'Date_Livraison': ['exact', 'lt', 'gt'],
            'Fournisseur': ['exact', 'icontains'],
            'Garantie': ['exact'],
            'Lot_SN': ['exact', 'icontains'],
            'Quantite_Livre': ['exact', 'lt', 'gt'],
            'Prix_unit': ['exact', 'lt', 'gt'],
            'Prix_total': ['exact', 'lt', 'gt'],
            'Reduction': ['exact'],
            'Marque': ['exact', 'icontains'],
            'Modele': ['exact', 'icontains'],
            'Destinataire': ['exact'],
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Rendre tous les filtres optionnels
        for field in self.form.fields.values():
            field.required = False
            
